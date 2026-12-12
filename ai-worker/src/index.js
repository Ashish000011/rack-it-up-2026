// Pahunch AI: writes accessible names for images and icons that have none, for Pahunch's
// auto-fix. It asks Llama 4 Scout on Cloudflare Workers AI. Pahunch's own rules check every
// answer before the app uses it, and the app falls back to its rule-based fixes whenever this
// service is slow, down or out of quota.
//
// Gemma 4 on Adaption's hosted inference is built in but off: on 12 Dec 2026 Adaption's API
// answered every request from Cloudflare Workers with a bare 403, even one with no key, while
// the same request from a PC got Adaption's normal reply. It is used only when ADAPTION = "on"
// in wrangler.toml and an ADAPTION_API_KEY secret is set.
//
// POST /describe  { tasks: [{ id, kind, lang, page, context, hint, image? }], provider? }
//   -> { results: [{ id, text, lang, decorative, provider, model, cached } | { id, error }] }
// GET  /          -> { ok, providers }

export const PROVIDERS = {
  adaption: { model: 'gemma-4-31b-it', url: 'https://api.prod.adaptionlabs.ai/api/v1/chat/completions' },
  cloudflare: { model: '@cf/meta/llama-4-scout-17b-16e-instruct' },
};
const PROMPT_VERSION = 'v4';
const ALLOWED_ORIGINS = new Set([
  'https://ashish000011.github.io',
  'http://localhost:8080',
  'http://127.0.0.1:8080',
]);
const MAX_BODY = 4_000_000;          // bytes per request
const MAX_TASKS = 12;
const MAX_IMAGE_CHARS = 700_000;     // a data: URL of about 500 KB
const MAX_TEXT = 400;
const RATE_PER_MINUTE = 60;          // tasks per IP per minute, per Worker instance
const CACHE_SECONDS = 60 * 60 * 24 * 30;
const ADAPTION_TIMEOUT_MS = 15_000;

export const KINDS = {
  img: 'an image. Write its alt text.',
  'image-button': 'an image used as a button. Write the button\'s name.',
  button: 'an icon-only button. Write the button\'s name: what it does.',
  link: 'an icon-only link. Write the link\'s name: what it does or where it goes.',
};

// v3: tested on the words-in-images cases invented with Adaption, v2 shortened labels ("Click
// HERE to verify" became "Verify") and sometimes copied the page text instead of reading the
// picture, so reading the picture's words exactly now comes first. v4: v3 sometimes gave the
// image's file name ("helpline-banner") instead of reading its words, so clues from the code
// are now only clues too.
export const SYSTEM = [
  'You write accessible names for images and icons on Indian websites, for blind people who use screen readers and for people who use voice control.',
  'Reply with one JSON object and nothing else, like {"text": "Take selfie", "lang": "en", "decorative": false}.',
  'Rules, in this order:',
  '1. Read the picture first. If it shows words, the name is exactly those words, letter for letter, in their own script (keep Hindi in Devanagari and Tamil in Tamil script), even for a button or link. Do not shorten, reword, correct, translate or add to them, not even "logo" or "button": voice control users say the words they see. "lang" is the language code of those words, such as "hi" for Hindi.',
  '2. A button or link whose picture has no words: say what it does in 1 to 5 words, such as "Take selfie" or "Get a new code". Name the action, not the icon: never "Camera icon".',
  '3. A logo with no words: the organisation\'s name followed by "logo".',
  '4. A CAPTCHA (distorted letters or numbers to type): exactly "CAPTCHA image", never the characters.',
  '5. Anything else: what matters to someone filling in the form, in under 15 words.',
  'The text around the element and the clues from the page\'s code, such as a file name, only help with a picture that has no words: what it does, or whose logo it is. Never copy them into the name in place of reading the picture, and never give a file name as the name.',
  'Never start with "Image of", "Picture of" or "Icon of". If an image is only decoration, set "decorative" to true and "text" to "".',
].join('\n');

export function userPrompt(t) {
  return [
    `The element is ${KINDS[t.kind] || KINDS.img}`,
    `Page: "${t.page || ''}"`,
    `Page language: ${t.lang || 'en'}`,
    `Text around it, with [HERE] where the element is: "${t.context || ''}"`,
    `Clues from the page's code: "${t.hint || ''}"`,
    t.image ? 'The picture is attached.' : 'There is no picture: work from the clues and the text.',
    'Write the name in the page language, unless the picture\'s own words are in another language.',
  ].join('\n');
}

const clip = (s, n = MAX_TEXT) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export function cleanTask(t, i) {
  if (!t || typeof t !== 'object') return { id: String(i), error: 'bad_task' };
  const task = {
    id: clip(t.id ?? i, 40),
    kind: Object.hasOwn(KINDS, t.kind) ? t.kind : 'img',
    lang: /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(t.lang || '') ? t.lang.toLowerCase() : 'en',
    page: clip(t.page, 120),
    context: clip(t.context),
    hint: clip(t.hint, 200),
    image: null,
  };
  if (t.image) {
    if (typeof t.image !== 'string' || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(t.image)) return { id: task.id, error: 'bad_image' };
    if (t.image.length > MAX_IMAGE_CHARS) return { id: task.id, error: 'image_too_big' };
    task.image = t.image;
  }
  if (!task.image && !task.hint && !task.context) return { id: task.id, error: 'nothing_to_describe' };
  return task;
}

// Models sometimes wrap the JSON in prose or code fences, so take the outermost object.
export function parseAnswer(raw) {
  let a = raw;
  if (typeof raw === 'string') {
    const s = raw.trim();
    const i = s.indexOf('{');
    const j = s.lastIndexOf('}');
    a = null;
    if (i >= 0 && j > i) { try { a = JSON.parse(s.slice(i, j + 1)); } catch { a = null; } }
    if (!a) a = { text: s.replace(/^["'`]+|["'`]+$/g, ''), lang: '', decorative: false };
  }
  if (!a || typeof a !== 'object') return { text: '', lang: '', decorative: false };
  return {
    text: clip(a.text, 150),
    lang: /^[a-z]{2,3}$/i.test(a.lang || '') ? a.lang.toLowerCase() : '',
    decorative: a.decorative === true,
  };
}

function messages(task) {
  const content = [{ type: 'text', text: userPrompt(task) }];
  if (task.image) content.push({ type: 'image_url', image_url: { url: task.image } });
  return [{ role: 'system', content: SYSTEM }, { role: 'user', content }];
}

async function askAdaption(task, env) {
  const res = await fetch(PROVIDERS.adaption.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ADAPTION_API_KEY.trim()}`, 'User-Agent': 'pahunch-ai/1.0' },
    body: JSON.stringify({ model: PROVIDERS.adaption.model, messages: messages(task), max_tokens: 120, temperature: 0.1 }),
    signal: AbortSignal.timeout(ADAPTION_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`adaption_${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

async function askCloudflare(task, env) {
  const out = await env.AI.run(PROVIDERS.cloudflare.model, { messages: messages(task), max_tokens: 120, temperature: 0.1 });
  return out?.response ?? out;
}

const ASK = { adaption: askAdaption, cloudflare: askCloudflare };

// Adaption first when it is switched on and has a key; a request can pin one provider, for
// comparing them.
export function providerOrder(env, pinned) {
  const available = Object.keys(PROVIDERS).filter(p => p !== 'adaption' || (env.ADAPTION === 'on' && env.ADAPTION_API_KEY));
  if (pinned) return available.includes(pinned) ? [pinned] : [];
  return available;
}

async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function describe(task, env, ctx, order) {
  const base = await sha256(JSON.stringify([task.kind, task.lang, task.page, task.context, task.hint, task.image]));
  let lastError = null;
  for (const provider of order) {
    const { model } = PROVIDERS[provider];
    const key = `${PROMPT_VERSION}:${provider}:${model}:${base}`;
    if (env.CACHE) {
      const hit = await env.CACHE.get(key, 'json');
      if (hit) return { id: task.id, ...hit, provider, model, cached: true };
    }
    try {
      const answer = parseAnswer(await ASK[provider](task, env));
      if (!answer.text && !answer.decorative) throw new Error('empty_answer');
      if (env.CACHE) ctx.waitUntil(env.CACHE.put(key, JSON.stringify(answer), { expirationTtl: CACHE_SECONDS }));
      return { id: task.id, ...answer, provider, model, cached: false };
    } catch (e) {
      lastError = e;
      console.log(`${provider} failed: ${String(e && e.message || e).slice(0, 400)}`);
    }
  }
  return { id: task.id, error: errorCode(lastError) };
}

const hits = new Map();
function overLimit(ip, n) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || now > h.reset) { hits.set(ip, { count: n, reset: now + 60_000 }); return false; }
  h.count += n;
  return h.count > RATE_PER_MINUTE;
}

export function errorCode(e) {
  const m = String(e?.message || e || '');
  if (/4006|allocation|quota|neurons/i.test(m)) return 'quota';
  if (/timeout|abort/i.test(m)) return 'timeout';
  return 'ai_error';
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const cors = ALLOWED_ORIGINS.has(origin)
      ? { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }
      : { Vary: 'Origin' };
    if (request.method === 'OPTIONS') return new Response(null, { status: ALLOWED_ORIGINS.has(origin) ? 204 : 403, headers: cors });

    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/') {
      return json({ ok: true, providers: providerOrder(env).map(p => ({ provider: p, model: PROVIDERS[p].model })) }, 200, cors);
    }
    if (request.method !== 'POST' || pathname !== '/describe') return json({ error: 'not_found' }, 404, cors);
    if (!ALLOWED_ORIGINS.has(origin)) return json({ error: 'origin_not_allowed' }, 403, cors);

    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: 'too_big' }, 413, cors);
    let body;
    try { body = JSON.parse(raw); } catch { return json({ error: 'bad_json' }, 400, cors); }
    const tasks = (Array.isArray(body?.tasks) ? body.tasks : []).slice(0, MAX_TASKS).map(cleanTask);
    if (!tasks.length) return json({ error: 'no_tasks' }, 400, cors);
    const order = providerOrder(env, typeof body.provider === 'string' ? body.provider : '');
    if (!order.length) return json({ error: 'provider_unavailable' }, 400, cors);

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (overLimit(ip, tasks.length)) return json({ error: 'rate_limited' }, 429, cors);

    const results = await Promise.all(tasks.map(t => (t.error ? t : describe(t, env, ctx, order))));
    return json({ results }, 200, cors);
  },
};

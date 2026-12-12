// The browser side of AI naming: draw each image to a PNG and ask Pahunch's AI service
// (ai-worker/) to name it. Only the images and the text near them are sent, and only when
// AI naming is on. Every answer is checked by engine/ai-names.js before it is used.
export const AI_URL = 'https://pahunch-ai.pahunch.workers.dev/describe';
export const PAGE_URL = AI_URL.replace(/\/describe$/, '/page');
export const PROVIDER_LABEL = {
  adaption: 'Gemma 4 on Adaption',
  cloudflare: 'Llama 4 Scout on Cloudflare Workers AI',
};
const BATCH = 12;

function loadImage(url, cors) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image did not load'));
    img.src = url;
  });
}

// Long side between 160 and 512 pixels: small icons are drawn bigger so the model can see them.
function fit(w, h) {
  const long = Math.max(w, h) || 1;
  const s = Math.min(512, Math.max(160, long)) / long;
  return [Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s))];
}

// A PNG data URL for the task's picture, or '' when it can't be drawn (for example an
// image on another site that doesn't allow it). The AI then works from the text alone.
export async function imageFor(source, base) {
  if (!source) return '';
  let url = '';
  let blobUrl = '';
  if (source.type === 'svg') {
    let markup = source.markup;
    if (!/\sxmlns=/.test(markup)) markup = markup.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    url = blobUrl = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }));
  } else {
    try { url = new URL(source.url, base || location.href).href; } catch { return ''; }
    if (!/^(https?:|data:image\/)/i.test(url)) return '';
  }
  try {
    const cross = !blobUrl && !url.startsWith('data:') && new URL(url).origin !== location.origin;
    const img = await loadImage(url, cross);
    const isSvg = Boolean(blobUrl) || /\.svg(\?|#|$)/i.test(url);
    const [w, h] = fit(img.naturalWidth || source.width || 64, img.naturalHeight || source.height || 64);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = canvas.toDataURL('image/png');
    // A blank result means the browser refused to draw it; send no picture rather than a blank one.
    return data.length > 200 || !isSvg ? data : '';
  } catch {
    return '';
  } finally {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  }
}

async function post(tasks, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(AI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tasks }),
      signal: ctrl.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error === 'rate_limited' ? 'too many requests, try again in a minute' : data.error || `the service answered ${res.status}`);
    return data.results || [];
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('the AI service took too long');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

// Ask for names in batches. Throws only if no batch could be answered.
export async function describeAll(tasks, timeoutMs = 30000) {
  const out = [];
  let lastError = null;
  for (let i = 0; i < tasks.length; i += BATCH) {
    try {
      out.push(...await post(tasks.slice(i, i + BATCH), timeoutMs));
    } catch (err) {
      lastError = err;
    }
  }
  if (!out.length && lastError) throw lastError;
  return out;
}

/* ---------- Fetching a public page to check ---------- */
// The browser can't read another site's HTML itself, so Pahunch's AI service fetches the page
// and sends back only its final address and its HTML, with the page's scripts never run.

// "example.gov.in/apply" becomes an https address; anything that already names a scheme
// (https:, http:, ftp:, mailto:, javascript:) is left exactly as it was, so the form can
// refuse it. A port is not a scheme: "example.gov.in:8443/kyc" still gets https://.
export function withScheme(address) {
  const text = String(address ?? '').trim();
  if (!text) return '';
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(text)) return text;
  return `https://${text}`;
}

// The address in a link such as #url=https%3A%2F%2Fexample.gov.in%2Fapply: decoded, so it can
// go straight into the box, and left bare when it is bare, so withScheme() adds the https://.
// An address that won't decode is kept as written, so the form can say it isn't a web address.
// Any other hash, and an address that is empty or only spaces, gives '' (nothing to check).
export function addressFromHash(hash) {
  const m = /^#url=(.+)$/.exec(String(hash ?? '').trim());
  if (!m) return '';
  let address = m[1];
  try { address = decodeURIComponent(address); } catch { /* keep it as written */ }
  return address.trim();
}

const PAGE_MESSAGES = new Map([
  ['upstream_401', 'That site turned Pahunch away. Open the page and use the bookmarklet, or paste its HTML.'],
  ['upstream_403', 'That site turned Pahunch away. Open the page and use the bookmarklet, or paste its HTML.'],
  ['not_html', "That address isn't a web page."],
  ['too_large', 'That page is over 3 MB, too big to fetch. Paste its HTML instead.'],
  ['timeout', 'That site took too long to answer.'],
  ['rate_limited', 'Too many pages at once. Wait a minute and try again.'],
]);
const BAD_URL = "That isn't a public web address Pahunch can fetch.";
const PAGE_FAILED = "Pahunch couldn't fetch that page. Paste its HTML instead.";

// One plain sentence for the person, for each code the service can send back.
export function pageError(code, reason = '') {
  if (code === 'bad_url') {
    const why = String(reason || '').trim();
    if (!why) return BAD_URL;
    const sentence = why.charAt(0).toUpperCase() + why.slice(1);
    return `${BAD_URL} ${/[.!?]$/.test(sentence) ? sentence : `${sentence}.`}`;
  }
  return PAGE_MESSAGES.get(code) || PAGE_FAILED;
}

function pageFailure(code, reason = '') {
  const err = new Error(code);
  err.code = code;
  err.reason = reason;
  return err;
}

// Ask the service for a public page. Resolves to { url, html }, the final address after any
// redirects, or throws an Error whose `code` is the service's error code, or 'timeout' when
// the service didn't answer in time, or 'network' when the request itself could not be made.
// The service gives up on a slow site after 25 seconds and then answers { error: 'timeout' },
// so the browser waits longer (40 seconds) and the service's own answer is the one that arrives:
// a slow government site is told it took too long, not that the page couldn't be fetched.
export async function fetchPage(url, timeoutMs = 40000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(PAGE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal: ctrl.signal,
    });
  } catch (err) {
    throw pageFailure(err && err.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data.html !== 'string') {
    const code = (data && typeof data.error === 'string' && data.error)
      || (res.ok ? 'fetch_failed' : `upstream_${res.status}`);
    throw pageFailure(code, data && typeof data.reason === 'string' ? data.reason : '');
  }
  return { url: typeof data.url === 'string' ? data.url : String(url), html: data.html };
}

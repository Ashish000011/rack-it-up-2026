// The browser side of AI naming: draw each image to a PNG and ask Pahunch's AI service
// (ai-worker/) to name it. Only the images and the text near them are sent, and only when
// AI naming is on. Every answer is checked by engine/ai-names.js before it is used.
export const AI_URL = 'https://pahunch-ai.pahunch.workers.dev/describe';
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

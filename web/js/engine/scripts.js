// Unicode ranges for the scripts used to write India's scheduled languages, with the
// language codes a page may declare for text in each script.
export const SCRIPTS = [
  { name: 'Devanagari', from: 0x0900, to: 0x097f, lang: 'hi', label: 'Hindi', langs: ['hi', 'mr', 'ne', 'sa', 'kok', 'mai', 'doi', 'brx', 'sd', 'ks'] },
  { name: 'Bengali', from: 0x0980, to: 0x09ff, lang: 'bn', label: 'Bengali', langs: ['bn', 'as', 'mni'] },
  { name: 'Gurmukhi', from: 0x0a00, to: 0x0a7f, lang: 'pa', label: 'Punjabi', langs: ['pa'] },
  { name: 'Gujarati', from: 0x0a80, to: 0x0aff, lang: 'gu', label: 'Gujarati', langs: ['gu'] },
  { name: 'Odia', from: 0x0b00, to: 0x0b7f, lang: 'or', label: 'Odia', langs: ['or'] },
  { name: 'Tamil', from: 0x0b80, to: 0x0bff, lang: 'ta', label: 'Tamil', langs: ['ta'] },
  { name: 'Telugu', from: 0x0c00, to: 0x0c7f, lang: 'te', label: 'Telugu', langs: ['te'] },
  { name: 'Kannada', from: 0x0c80, to: 0x0cff, lang: 'kn', label: 'Kannada', langs: ['kn'] },
  { name: 'Malayalam', from: 0x0d00, to: 0x0d7f, lang: 'ml', label: 'Malayalam', langs: ['ml'] },
  { name: 'Ol Chiki', from: 0x1c50, to: 0x1c7f, lang: 'sat', label: 'Santali', langs: ['sat'] },
  { name: 'Meetei Mayek', from: 0xabc0, to: 0xabff, lang: 'mni', label: 'Manipuri', langs: ['mni'] },
  { name: 'Arabic', from: 0x0600, to: 0x06ff, lang: 'ur', label: 'Urdu', langs: ['ur', 'ks', 'sd'] },
];

export function scriptOf(codePoint) {
  for (const s of SCRIPTS) if (codePoint >= s.from && codePoint <= s.to) return s;
  return null;
}

// The Indian script with the most letters in `text`, if it has at least `min` of them.
export function dominantScript(text, min = 3) {
  const counts = new Map();
  for (const ch of text) {
    const s = scriptOf(ch.codePointAt(0));
    if (s) counts.set(s, (counts.get(s) || 0) + 1);
  }
  let best = null;
  let most = 0;
  for (const [s, n] of counts) if (n > most) { best = s; most = n; }
  return most >= min ? { script: best, count: most } : null;
}

export function primaryLang(tag) {
  return (tag || '').trim().toLowerCase().split(/[-_]/)[0];
}

export function langFits(tag, script) {
  return script.langs.includes(primaryLang(tag));
}

// The language in force for an element: its own lang attribute or the nearest ancestor's.
export function effectiveLang(el) {
  const holder = el && el.closest('[lang]');
  return holder ? holder.getAttribute('lang') : '';
}

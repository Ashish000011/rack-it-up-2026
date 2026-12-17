// A complaint letter that a blocked customer can send to get a page fixed. It lists the
// barriers Pahunch found, cites the Supreme Court judgment and the law, and says where the
// customer goes next if the company doesn't reply. English and Hindi. A pure function, so the
// app and the tests share it.
import { WHO } from './refs.js';

// Who runs the page decides the escalation path.
export const REGULATORS = ['rbi', 'sebi', 'gov'];

const MAX_LISTED = 8;

const WHO_HI = {
  blind: 'स्क्रीन रीडर इस्तेमाल करने वाले दृष्टिबाधित लोग',
  lowvision: 'कम दृष्टि वाले लोग',
  motor: 'टच के बजाय कीबोर्ड या स्विच इस्तेमाल करने वाले लोग',
  deaf: 'बधिर और कम सुनने वाले लोग',
  face: 'जो लोग इशारे पर पलक नहीं झपका सकते या चेहरे की जाँच पास नहीं कर पाते, जैसे एसिड-अटैक सर्वाइवर',
  cognitive: 'संज्ञानात्मक या सीखने संबंधी दिव्यांगता वाले लोग, और कई बुज़ुर्ग',
};

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };

// Blockers first, then by impact. If anything is serious, only the serious issues are listed.
function pick(issues) {
  const sorted = [...issues].sort((a, b) => (Number(b.blocks) - Number(a.blocks))
    || ((IMPACT_ORDER[a.impact] ?? 9) - (IMPACT_ORDER[b.impact] ?? 9)));
  const main = sorted.filter(i => i.blocks || i.impact === 'critical' || i.impact === 'serious');
  return main.length ? main : sorted;
}

const lowerFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
const join = (xs, and) => {
  if (xs.length < 2) return xs.join('');
  const sep = xs.some(x => x.includes(',')) ? ';' : ',';
  return `${xs.slice(0, -1).join(`${sep} `)}${xs.length > 2 || sep === ';' ? sep : ''} ${and} ${xs[xs.length - 1]}`;
};
const wcagOf = i => (i.wcag || []).map(w => (typeof w === 'string' ? w : w.sc)).filter(Boolean);

const EN = {
  subject: page => `Accessibility barriers on ${page} stop disabled customers`,
  intro: (page, date, n, b, k) => `I could not use ${page} because of accessibility barriers. An automated check of the page with Pahunch on ${date} found ${n === 1 ? '1 accessibility issue' : `${n} accessibility issues`}${b ? `, ${b === n ? (b === 1 ? 'and it stops' : 'and all of them stop') : `${b} of which stop${b === 1 ? 's' : ''}`} disabled people from finishing it` : ' that make it harder for disabled people to use'}. The most serious ${k === 1 ? 'is' : 'are'}:`,
  item: (k, i) => {
    const who = i.who.map(w => lowerFirst(WHO[w] || w));
    const effect = !who.length ? 'It makes the page harder to use.'
      : i.blocks ? `It stops ${join(who, 'and')}.` : `It makes the page hard to use for ${join(who, 'and')}.`;
    const wcag = wcagOf(i);
    return `${k}. ${i.title}. ${effect}${wcag.length ? ` (WCAG ${wcag.join(', ')})` : ''}`;
  },
  more: m => `…and ${m} more.`,
  law: {
    rbi: 'RBI told the banks and other entities it regulates to comply with this judgment on 14 August 2025.',
    sebi: 'SEBI\'s circular of 31 July 2025 makes digital accessibility mandatory for every entity it regulates.',
    gov: 'The Guidelines for Indian Government Websites and Apps (GIGW 3.0) require government websites to meet WCAG 2.1 Level AA.',
  },
  sc: 'In Pragya Prasun & Ors. v. Union of India (2025 INSC 599, decided on 30 April 2025), the Supreme Court held that inclusive and meaningful digital access is part of the right to life under Article 21, and directed that digital KYC and other digital services be made accessible to persons with disabilities.',
  act: 'The Rights of Persons with Disabilities Act, 2016 (sections 40, 42 and 46) also requires services to be accessible.',
  ask: ['I request you to:',
    '1. Fix these barriers, and tell me in writing what you will do and by when.',
    '2. Until then, give me another way to complete this, such as video KYC or help from a person, at no extra cost.'],
  next: {
    rbi: 'If I do not get a reply within 30 days, or I am not satisfied with it, I will complain to the RBI Ombudsman at https://cms.rbi.org.in under the Reserve Bank - Integrated Ombudsman Scheme, 2021.',
    sebi: 'If this is not resolved within 21 days, I will complain on SEBI\'s SCORES portal at https://scores.sebi.gov.in.',
    gov: 'If I do not get a reply within 30 days, I will complain on the government\'s grievance portal at https://pgportal.gov.in and to the Chief Commissioner for Persons with Disabilities.',
  },
  head: (org, date) => ['To', 'The Grievance Redressal Officer', org || '[Name of the bank or company]', '', `Date: ${date}`, '', 'Dear Sir or Madam,'],
  sign: ['Yours faithfully,', '[Your name]', '[Customer ID or registered mobile number]', '[Email or phone number]'],
  subjectLabel: 'Subject',
};

const HI = {
  subject: page => `${page} पर सुलभता की बाधाएँ दिव्यांग ग्राहकों को रोकती हैं`,
  intro: (page, date, n, b, k) => `सुलभता (एक्सेसिबिलिटी) की बाधाओं के कारण मैं ${page} का इस्तेमाल नहीं कर पाया/पाई। ${date} को Pahunch से इस पेज की स्वचालित जाँच में सुलभता की ${n === 1 ? '1 समस्या मिली' : `${n} समस्याएँ मिलीं`}${b ? (b === n ? (n === 1 ? ', जो दिव्यांग लोगों को यह काम पूरा करने से रोकती है' : ', जो सभी दिव्यांग लोगों को यह काम पूरा करने से रोकती हैं') : `, जिनमें से ${b} दिव्यांग लोगों को यह काम पूरा करने से ${b === 1 ? 'रोकती है' : 'रोकती हैं'}`) : `, जो दिव्यांग लोगों के लिए इसे इस्तेमाल करना मुश्किल ${n === 1 ? 'बनाती है' : 'बनाती हैं'}`}। सबसे गंभीर ${k === 1 ? 'यह है' : 'ये हैं'}:`,
  item: (k, i) => {
    const who = i.who.map(w => WHO_HI[w] || WHO[w] || w);
    const effect = !who.length ? 'इससे पेज इस्तेमाल करना मुश्किल होता है।'
      : i.blocks ? `इससे रुकते हैं: ${join(who, 'और')}।` : `इससे मुश्किल होती है: ${join(who, 'और')}।`;
    const wcag = wcagOf(i);
    return `${k}. ${i.title} — ${effect}${wcag.length ? ` (WCAG ${wcag.join(', ')})` : ''}`;
  },
  more: m => `…और ${m} अन्य।`,
  law: {
    rbi: 'RBI ने 14 अगस्त 2025 को बैंकों और अपने अन्य विनियमित संस्थानों से इस फ़ैसले का पालन करने को कहा।',
    sebi: 'SEBI के 31 जुलाई 2025 के परिपत्र ने उसके सभी विनियमित संस्थानों के लिए डिजिटल सुलभता अनिवार्य की है।',
    gov: 'भारत सरकार की वेबसाइटों और ऐप्स के दिशानिर्देश (GIGW 3.0) सरकारी वेबसाइटों के लिए WCAG 2.1 लेवल AA ज़रूरी करते हैं।',
  },
  sc: 'प्रज्ञा प्रसून व अन्य बनाम भारत संघ (2025 INSC 599, 30 अप्रैल 2025 को निर्णीत) में सर्वोच्च न्यायालय ने माना कि समावेशी और सार्थक डिजिटल पहुँच अनुच्छेद 21 के तहत जीवन के अधिकार का हिस्सा है, और निर्देश दिया कि डिजिटल KYC और अन्य डिजिटल सेवाएँ दिव्यांग लोगों के लिए सुलभ बनाई जाएँ।',
  act: 'दिव्यांगजन अधिकार अधिनियम, 2016 (धारा 40, 42 और 46) भी सेवाओं को सुलभ बनाना अनिवार्य करता है।',
  ask: ['मेरा अनुरोध है कि:',
    '1. इन बाधाओं को ठीक करें, और मुझे लिखित में बताएँ कि आप क्या करेंगे और कब तक।',
    '2. तब तक मुझे यह काम पूरा करने का कोई दूसरा तरीका दें, जैसे वीडियो KYC या किसी व्यक्ति की मदद, बिना किसी अतिरिक्त शुल्क के।'],
  next: {
    rbi: 'अगर मुझे 30 दिनों में जवाब नहीं मिलता, या मैं जवाब से संतुष्ट नहीं हूँ, तो मैं रिज़र्व बैंक - एकीकृत लोकपाल योजना, 2021 के तहत https://cms.rbi.org.in पर RBI लोकपाल से शिकायत करूँगा/करूँगी।',
    sebi: 'अगर 21 दिनों में इसका समाधान नहीं होता, तो मैं SEBI के SCORES पोर्टल https://scores.sebi.gov.in पर शिकायत करूँगा/करूँगी।',
    gov: 'अगर मुझे 30 दिनों में जवाब नहीं मिलता, तो मैं सरकार के शिकायत पोर्टल https://pgportal.gov.in पर और मुख्य आयुक्त, दिव्यांगजन से शिकायत करूँगा/करूँगी।',
  },
  head: (org, date) => ['सेवा में,', 'शिकायत निवारण अधिकारी', org || '[बैंक या कंपनी का नाम]', '', `दिनांक: ${date}`, '', 'महोदय/महोदया,'],
  sign: ['भवदीय,', '[आपका नाम]', '[ग्राहक आईडी या पंजीकृत मोबाइल नंबर]', '[ईमेल या फ़ोन नंबर]'],
  subjectLabel: 'विषय',
};

/**
 * @param {object} o
 * @param {Array} o.issues  issues from audit(): { title, blocks, impact, who, wcag }
 * @param {string} o.page   the page's address or name
 * @param {string} [o.org]  the bank or company; left as a [placeholder] when empty
 * @param {Date} [o.date]
 * @param {'en'|'hi'} [o.lang]
 * @param {'rbi'|'sebi'|'gov'} [o.reg]  who regulates the page, for the escalation path
 * @returns {{ subject: string, text: string, listed: number }}
 */
export function complaintLetter({ issues, page, org = '', date = new Date(), lang = 'en', reg = 'rbi' }) {
  const T = lang === 'hi' ? HI : EN;
  const R = REGULATORS.includes(reg) ? reg : 'rbi';
  const when = date.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
  const picked = pick(issues);
  const listed = picked.slice(0, MAX_LISTED);
  const blockers = issues.filter(i => i.blocks).length;
  const subject = T.subject(page);
  const lines = [
    `${T.subjectLabel}: ${subject}`, '',
    ...T.head(org, when), '',
    T.intro(page, when, issues.length, blockers, listed.length), '',
    ...listed.map((i, k) => T.item(k + 1, i)),
    ...(picked.length > listed.length ? [T.more(picked.length - listed.length)] : []), '',
    `${T.sc} ${T.law[R]} ${T.act}`, '',
    ...T.ask, '',
    T.next[R], '',
    ...T.sign,
  ];
  return { subject, text: lines.join('\n'), listed: listed.length };
}

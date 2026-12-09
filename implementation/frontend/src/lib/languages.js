// languages for talking and listening in the browser
// rec = the code the browser's speech recognition and voices use, ai = the name told to the AI
export const LANGS = {
  en: { label: 'English', rec: 'en-US', ai: 'English', wake: 'punte, buddy' },
  ko: { label: '한국어 (Korean)', rec: 'ko-KR', ai: 'Korean', wake: '버디, 버드' },
  ja: { label: '日本語 (Japanese)', rec: 'ja-JP', ai: 'Japanese', wake: 'バディ, バディー' },
  hi: { label: 'हिन्दी (Hindi)', rec: 'hi-IN', ai: 'Hindi', wake: 'बडी, बड्डी' }
};

export const langOf = S => (S && LANGS[S.lang] ? S.lang : 'en');

// the wake names for the chosen language (English keeps the old setting)
export const wakeFor = S => {
  const l = langOf(S);
  return l === 'en' ? (S.wake || LANGS.en.wake) : ((S.wakes && S.wakes[l]) || LANGS[l].wake);
};

// text with only plain letters (hello, thanks) is spoken in English, the rest in the chosen language
export const speakLang = (text, lang) => (lang && lang !== 'en' && LANGS[lang] && /[^\x00-\x7F]/.test(String(text)) ? lang : 'en');

const fitsLang = (v, code) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(code);

// a language is offered only when this computer has a voice for it, so Punte never speaks it with the wrong accent
export const haveVoice = (voices, code) => code === 'en' || voices.some(v => fitsLang(v, code));

// the voice of this computer for a language: the chosen voice if it fits, else the first voice of that language
export function pickVoice(voices, chosen, code) {
  const fits = v => fitsLang(v, code);
  const mine = voices.find(v => v.name === chosen);
  if (mine && (code === 'en' || fits(mine))) return mine;
  return code === 'en' ? null : (voices.find(fits) || null);
}

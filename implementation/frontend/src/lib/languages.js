// languages for talking and listening in the browser
// rec = the code the browser's speech recognition and voices use, ai = the name told to the AI
export const LANGS = {
  en: { label: 'English', rec: 'en-US', ai: 'English', wake: 'punte, buddy' },
  ko: { label: '한국어 (Korean)', rec: 'ko-KR', ai: 'Korean', wake: '버디, 버드' },
  ja: { label: '日本語 (Japanese)', rec: 'ja-JP', ai: 'Japanese', wake: 'バディ, バディー' },
  hi: { label: 'हिन्दी (Hindi)', rec: 'hi-IN', ai: 'Hindi', wake: 'बडी, बड्डी' },
  ne: { label: 'नेपाली (Nepali)', rec: 'ne-NP', ai: 'Nepali', wake: 'बडी, बड्डी' }
};

// the language Punte answers and speaks in
export const langOf = S => (S && LANGS[S.lang] ? S.lang : 'en');
// the language the person speaks (what the microphone listens for)
export const inLangOf = S => (S && LANGS[S.inLang] ? S.inLang : 'en');

// the wake names for the language the person speaks (English keeps the old setting)
export const wakeFor = S => {
  const l = inLangOf(S);
  return l === 'en' ? (S.wake || LANGS.en.wake) : ((S.wakes && S.wakes[l]) || LANGS[l].wake);
};

// text with only plain letters (hello, thanks) is spoken in English, the rest in the chosen language
export const speakLang = (text, lang) => (lang && lang !== 'en' && LANGS[lang] && /[^\x00-\x7F]/.test(String(text)) ? lang : 'en');

const fitsLang = (v, code) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith(code);

// a language is offered for answers only when a real voice exists for it: one on this computer or one on the server
export const haveVoice = (voices, code, serverLangs = []) => code === 'en' || voices.some(v => fitsLang(v, code)) || serverLangs.includes(code);

// the voices of this computer that speak a language, offline ones first (online ones can stop in the middle)
export const voicesFor = (voices, code) => voices.filter(v => fitsLang(v, code)).sort((a, b) => Number(!!b.localService) - Number(!!a.localService));

// the voice the person chose for the answer language
export const voiceFor = S => (S && S.voices && S.voices[langOf(S)]) || (langOf(S) === 'en' ? (S && S.voice) || '' : '');

// the voice of this computer for a language: the chosen voice if it fits, else the first voice of that language
export function pickVoice(voices, chosen, code) {
  const fits = v => fitsLang(v, code);
  const mine = voices.find(v => v.name === chosen);
  if (mine && (code === 'en' || fits(mine))) return mine;
  return voicesFor(voices, code)[0] || null;
}

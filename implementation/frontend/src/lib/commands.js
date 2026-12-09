// Small pure helpers (no React), so they are easy to test.
import { PHRASES } from './phrases.js';

export const EX = { neutral: 0, happy: 1, sad: 2, angry: 3, sleepy: 4, surprised: 5, love: 6, think: 7 };
export const NAMES = ['Neutral', 'Happy', 'Sad', 'Angry', 'Sleepy', 'Surprised', 'Love', 'Think'];
export const FACE_CLASS = ['', 'happy', 'sad', 'angry', 'sleepy', 'wow', 'love', 'think', 'happy'];

// Spoken or typed words that control the robot directly (no AI needed).
// inLang = the language the person speaks, outLang = the language Punte answers in
export function robotCommand(text, inLang = 'en', outLang = inLang) {
  const c = englishCommand(text) || localCommand(text, PHRASES[inLang]);
  if (c && c.say) c.say = PHRASES[outLang] ? PHRASES[outLang].stopped : 'Stopped.';
  return c;
}

function englishCommand(text) {
  const s = text.toLowerCase();
  if (/stop (the )?(music|song)/.test(s)) return { cmd: 'm:-1', say: 'Stopped.' };
  if (/play.*(music|song)/.test(s)) return { cmd: 'm:' + Math.floor(Math.random() * 3) };
  if (/(turn|rotate|look) left/.test(s)) return { cmd: 'r:-45' };
  if (/(turn|rotate|look) right/.test(s)) return { cmd: 'r:45' };
  if (/\bspin\b|\b360\b/.test(s)) return { cmd: 'r:360' };
  if (/face front|look front/.test(s)) return { cmd: 'p:0' };
  if (/\b(?:look|head|tilt) up\b/.test(s)) return { cmd: 'h:18' };
  if (/\b(?:look|head|tilt) down\b/.test(s)) return { cmd: 'h:-18' };
  if (/\b(?:head|look) (?:level|straight)\b/.test(s)) return { cmd: 'h:0' };
  if (/\b(?:beep|chirp)\b/.test(s)) return { cmd: 'c:2' };
  return null;
}

// the same commands in the chosen language
function localCommand(text, L) {
  if (!L) return null;
  const c = L.commands;
  if (c.stop.test(text)) return { cmd: 'm:-1', say: L.stopped };
  if (c.play.test(text)) return { cmd: 'm:' + Math.floor(Math.random() * 3) };
  if (c.left.test(text)) return { cmd: 'r:-45' };
  if (c.right.test(text)) return { cmd: 'r:45' };
  if (c.front.test(text)) return { cmd: 'p:0' };
  if (c.up.test(text)) return { cmd: 'h:18' };
  if (c.down.test(text)) return { cmd: 'h:-18' };
  if (c.beep.test(text)) return { cmd: 'c:2' };
  if (c.spin.test(text)) return { cmd: 'r:360' };
  return null;
}

const SITES = {
  youtube: 'https://www.youtube.com', google: 'https://www.google.com', gmail: 'https://mail.google.com',
  maps: 'https://maps.google.com', 'google maps': 'https://maps.google.com', translate: 'https://translate.google.com',
  github: 'https://github.com', wikipedia: 'https://www.wikipedia.org', naver: 'https://www.naver.com',
  facebook: 'https://www.facebook.com', instagram: 'https://www.instagram.com'
};

const GENERIC = /^(?:some |any |a |the )?(?:music|songs?|something)$/;
const youtube = q => ({
  url: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(GENERIC.test(q) ? 'popular music mix' : q),
  say: GENERIC.test(q) ? 'Opening music on YouTube.' : 'Searching YouTube for ' + q + '.',
  kind: GENERIC.test(q) ? 'music' : 'yt', arg: q
});

// Words that open a website or search: "open youtube", "play lofi on youtube", "play mr beast latest video", "google cats".
// Gives back { url, say } or null. It runs before robotCommand, so "play music on youtube" does not start the robot's own song.
export function openCommand(text, inLang = 'en', outLang = inLang) {
  const o = englishOpen(text) || localOpen(text, PHRASES[inLang]);
  const L = PHRASES[outLang];
  if (o && L) o.say = o.kind === 'music' ? L.music : o.kind === 'yt' ? L.searchYT(o.arg) : o.kind === 'google' ? L.searchG(o.arg) : L.opening(o.arg);
  else if (o) o.say = o.kind === 'music' ? 'Opening music on YouTube.' : o.kind === 'yt' ? 'Searching YouTube for ' + o.arg + '.' : o.kind === 'google' ? 'Searching Google for ' + o.arg + '.' : 'Opening ' + o.arg + '.';
  return o;
}

function englishOpen(text) {
  const s = text.toLowerCase().replace(/[!?,]+/g, ' ').replace(/\.+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:yes|yeah|ok|okay|please|hey|hi)\s+)+/, '');    // the recognizer often keeps a "yes" or "please" at the start
  const yt = s.match(/\bplay (.+?) (?:on|in|from) youtube\b/) ||
    s.match(/\bsearch (?:for )?(.+?) (?:on|in) youtube\b/) ||
    s.match(/\b(?:youtube|open youtube (?:and )?) ?(?:play|search) (?:for )?(.+)/);
  if (yt) return youtube(yt[1].replace(/^(?:for|me)\s+/, ''));
  const p = s.match(/^play (?:me )?(.+)/);                 // "play despacito" -> YouTube; "play a song" stays the robot's own tune
  if (p && !GENERIC.test(p[1])) return youtube(p[1]);
  const g = s.match(/^(?:google|search(?: google)?(?: for)?) (.+)/);
  if (g) return { url: 'https://www.google.com/search?q=' + encodeURIComponent(g[1]), say: 'Searching Google for ' + g[1] + '.', kind: 'google', arg: g[1] };
  const o = s.match(/^(?:open|go to|launch) (?:the )?(.+?)(?: (?:website|site|page|app))?$/);
  if (o) {
    const name = o[1];
    if (SITES[name]) return { url: SITES[name], say: 'Opening ' + name + '.', kind: 'site', arg: name };
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|io|dev|kr|np|edu)$/.test(name)) return { url: 'https://' + name, say: 'Opening ' + name + '.', kind: 'site', arg: name };
  }
  return null;
}

// "open YouTube", "search YouTube for ..." and "search Google for ..." in the chosen language
function localOpen(text, L) {
  if (!L) return null;
  const s = text.replace(/[!?,.！？。、]+/g, ' ').replace(/\s+/g, ' ').trim();
  let m = s.match(L.open.yt);
  if (m) {
    const q = m[1].trim();
    return L.open.generic.test(q) ? { ...youtube('music'), say: L.music } : { ...youtube(q), say: L.searchYT(q) };
  }
  m = s.match(L.open.google);
  if (m) return { url: 'https://www.google.com/search?q=' + encodeURIComponent(m[1].trim()), say: L.searchG(m[1].trim()), kind: 'google', arg: m[1].trim() };
  m = s.match(L.open.site);
  if (m) {
    const shown = m[1].trim();
    const key = L.sites[shown.replace(/\s+/g, '').toLowerCase().replace(/(?:사이트|홈페이지|앱|のサイト|サイト|ホームページ|アプリ|वेबसाइट|साइट)$/, '')];
    if (key && SITES[key]) return { url: SITES[key], say: L.opening(key), kind: 'site', arg: key };
  }
  return null;
}

// "buddy, robo" -> ['buddy', 'robo']
export const wakeNames = str => String(str || 'punte').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);

// "Buddy, tell me a joke" -> { woke: true, rest: 'tell me a joke' }
// The name must be a whole word, so the name "bud" does not wake on "budget".
export function wakeSplit(text, names) {
  for (const n of names) {
    const esc = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // plain letters must be a whole word; Korean, Japanese and Hindi names are found inside a sentence
    const re = /^[\x00-\x7F]+$/.test(n) ? new RegExp('(?<![\\p{L}\\p{N}])' + esc + '(?![\\p{L}\\p{N}])', 'iu') : new RegExp(esc, 'iu');
    const m = re.exec(text);
    if (m) return { woke: true, rest: text.slice(m.index + m[0].length).replace(/^[\s,.!?]+/, '') };
  }
  return { woke: false, rest: text };
}

export function systemPrompt(who, facts, language) {
  return 'You are Punte, a small friendly desk robot with an OLED face. Reply in 1-2 short sentences. ' +
    (language && language !== 'English' ? `Reply only in ${language}. Write the whole answer in ${language}; only the first tag stays in English. ` : '') +
    'Start the reply with one tag: [neutral], [happy], [sad], [angry], [sleepy], [surprised], [love] or [think]. ' +
    'You cannot open websites, play videos or search the internet yourself, so never say that you did. ' +
    'If something is worth remembering about the user, add a final line "REMEMBER: <fact>". ' +
    `Person in front of you: ${who || 'unknown'}.\nKnown facts:\n- ${facts.join('\n- ')}`;
}

// Splits the AI answer into the spoken text, the face tag and the new facts.
export function parseReply(raw) {
  const facts = [];
  let a = String(raw).replace(/REMEMBER:(.*)/g, (_, f) => { if (f.trim()) facts.push(f.trim().slice(0, 300)); return ''; }).trim();
  const m = a.match(/^\s*\[(\w+)\]/);
  const tag = m && m[1].toLowerCase() in EX ? m[1].toLowerCase() : 'neutral';
  a = a.replace(/^\s*\[\w+\]\s*/, '');
  return { text: a || '...', tag, facts };
}

// Small models add a "REMEMBER:" line to almost every answer. A fact is kept only when the person
// really told Punte something about themselves, and at most one fact is kept per answer.
const ASKING = /^\s*(what|who|where|when|why|how|which|do|does|did|can|could|is|are|will|would)\b/i;
const ABOUT_SELF = /\b(i am|i'm|im|i like|i love|i hate|i live|i work|i study|i was born|i have a|call me|my name|my favou?rite|remember)\b/i;
const CHAT_NOTE = /\b(asked|said|wanted|requested|greeted|started|ate|bought|just now|this conversation)\b/i;
const flat = s => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function keepFacts(userText, facts, known = []) {
  const text = String(userText || '');
  const seen = new Set(known.map(flat));
  const out = [];
  const add = f => {
    const k = flat(f);
    if (k && !seen.has(k) && !out.length) { seen.add(k); out.push(f); }
  };
  if (ASKING.test(text)) return out;
  const repeated = facts.some(f => seen.has(flat(f)));
  const aboutSelf = ABOUT_SELF.test(text.replace(/\b(like|as if|as though) i(?: am|'m)\b/gi, ''));   // "like I am 10" is not a fact
  if (aboutSelf) for (const f of facts) if (!CHAT_NOTE.test(f)) add(f);
  if (!out.length && !repeated) {                                   // "remember that ..." is saved even if the model forgot the REMEMBER line
    const m = text.match(/\bremember(?: that)?\s+(.{3,200})/i);
    if (m) {
      const f = m[1].trim().replace(/[.!?]+$/, '').replace(/\bmy\b/gi, 'their').replace(/\bi(?: am|'m)\b/gi, 'they are');
      add(f.charAt(0).toUpperCase() + f.slice(1));
    }
  }
  return out;
}

// Names of saved people, each once, with how many samples they have.
export function people(faces) {
  const map = new Map();
  for (const f of faces) map.set(f.n, (map.get(f.n) || 0) + 1);
  return [...map].map(([name, samples]) => ({ name, samples }));
}

// ---------- greetings, goodbyes and small talk (no AI needed, so they work offline and answer fast) ----------
const nameBit = n => (n ? ', ' + n : '');

export function greeting(name, hour, lang = 'en') {
  const L = PHRASES[lang];
  if (L) return hour >= 5 && hour < 12 ? L.morning(name) : hour >= 12 && hour < 18 ? L.afternoon(name) : hour >= 18 && hour < 22 ? L.evening(name) : L.late(name);
  if (hour >= 5 && hour < 12) return 'Good morning' + nameBit(name) + '!';
  if (hour >= 12 && hour < 18) return 'Good afternoon' + nameBit(name) + '!';
  if (hour >= 18 && hour < 22) return 'Good evening' + nameBit(name) + '!';
  return 'Hi' + nameBit(name) + ', you are up late!';
}

export function farewell(name, hour, lang = 'en') {
  const L = PHRASES[lang];
  if (L) return hour >= 21 || hour < 5 ? L.night(name) : hour >= 18 ? L.byeEvening(name) : L.byeDay(name);
  if (hour >= 21 || hour < 5) return 'Good night' + nameBit(name) + '! Sleep well.';
  if (hour >= 18) return 'Bye' + nameBit(name) + ', have a good evening!';
  return 'Bye' + nameBit(name) + ', have a nice day!';
}

// feelings the robot answers with sympathy: [words, answer, face]
const FEELINGS = [
  [['sad', 'lonely', 'depressed', 'upset'], "I'm sorry you feel that way. I'm here with you. If it stays heavy, please talk to a friend or someone you trust.", 'sad'],
  [['tired', 'exhausted', 'sick'], 'You sound worn out. Please rest a little and drink some water.', 'sad'],
  [['stressed', 'anxious', 'worried', 'scared'], 'Take a slow, deep breath with me. You can do this, one small step at a time.', 'love'],
  [['angry'], 'That sounds hard. I am listening if you want to talk about it.', 'sad'],
  [['bored'], 'Bored? I can play a song for you. Just say play a song.', 'happy']
];
const FEEL_KEYS = ['sad', 'tired', 'anxious', 'angry', 'bored'];   // the same order as FEELINGS
const FEEL_WORDS = FEELINGS.flatMap(f => f[0]).join('|');
const FEEL = new RegExp("\\b(?:i am|i'm|im|i feel|i felt|feeling)\\s+(?:so |very |really |a bit |kind of |pretty |just )?(" + FEEL_WORDS + ')\\b');
const NOT_FEEL = new RegExp("\\b(?:not|never|don't|dont|isn't|aren't)\\s+(?:\\w+\\s+)?(?:" + FEEL_WORDS + ')\\b');

// Short things people say that Punte can answer by itself. Gives { say, tag } or null.
export function smallTalk(text, name, hour, inLang = 'en', outLang = inLang) {
  const r = englishTalk(text, name, hour) || localTalk(text, inLang);
  if (!r) return null;
  return { say: r.say && outLang === 'en' ? r.say : render(r.key, name, hour, outLang), tag: r.tag };
}

// the same answer in the language Punte speaks
function render(key, name, hour, out) {
  const L = PHRASES[out];
  if (key === 'bye') return farewell(name, hour, out);
  if (key === 'hello') return greeting(name, hour, out);
  if (L) return L[key];
  if (key === 'thanks') return "You're welcome!";
  if (key === 'howAre') return "I'm doing great, thanks for asking! How are you?";
  if (key === 'badDay') return "I'm sorry today was hard. Tomorrow can be better. I'm here with you.";
  return FEELINGS[FEEL_KEYS.indexOf(key)][1];
}

// what a sentence in the chosen language means: { key, tag } or null
function localTalk(text, lang) {
  const L = PHRASES[lang];
  if (!L) return null;
  const s = String(text).replace(/[!?.,！？。、]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const w = L.words;
  const night = new Date().getHours() >= 21 || new Date().getHours() < 5;
  if (s.length <= 14 && w.thanks.test(s)) return { key: 'thanks', tag: 'happy' };
  if (s.length <= 18 && w.bye.test(s)) return { key: 'bye', tag: night ? 'sleepy' : 'happy' };
  if (s.length <= 14 && w.hello.test(s)) return { key: 'hello', tag: 'happy' };
  if (s.length <= 24 && w.howAre.test(s)) return { key: 'howAre', tag: 'happy' };
  if (s.length <= 40 && !/[?？]/.test(text)) {
    if (w.badDay.test(s)) return { key: 'badDay', tag: 'sad' };
    for (const [re, key, tag] of w.feel) if (re.test(s)) return { key, tag };
  }
  return null;
}

function englishTalk(text, name, hour) {
  const s = String(text).toLowerCase().replace(/[!?.,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const words = s.split(' ').length;
  if (words <= 4 && /^(?:thank you|thanks|thx)\b/.test(s)) return { say: "You're welcome!", tag: 'happy', key: 'thanks' };
  if (words <= 5 && /^(?:good ?bye|bye(?: bye)?|see you(?: later| soon| tomorrow)?|good night|i have to go|i gotta go)\b/.test(s)) {
    return { say: farewell(name, hour), tag: hour >= 21 || hour < 5 ? 'sleepy' : 'happy', key: 'bye' };
  }
  if (words <= 4 && /^(?:hello|hi|hey|yo|good (?:morning|afternoon|evening))\b/.test(s)) return { say: greeting(name, hour), tag: 'happy', key: 'hello' };
  if (/^how are you(?: doing| today)?$/.test(s)) return { say: "I'm doing great, thanks for asking! How are you?", tag: 'happy', key: 'howAre' };
  if (words <= 10 && !ASKING.test(s)) {
    if (/\b(?:bad|terrible|rough|awful|horrible|long) day\b/.test(s) && !NOT_FEEL.test(s)) {
      return { say: "I'm sorry today was hard. Tomorrow can be better. I'm here with you.", tag: 'sad', key: 'badDay' };
    }
    const m = s.match(FEEL);
    if (m && !NOT_FEEL.test(s)) {
      const f = FEELINGS.find(x => x[0].includes(m[1]));
      return { say: f[1], tag: f[2], key: FEEL_KEYS[FEELINGS.indexOf(f)] };
    }
  }
  return null;
}

// Something small to do when nobody has talked to Punte for a while.
// r1 and r2 are random numbers from 0 to 1. near = someone was seen a moment ago.
const IDLE = [
  { cmds: ['x:4'], tag: 'sleepy' },
  { cmds: ['x:5', 'c:2'], tag: 'surprised' },
  { cmds: ['x:1', 'h:12'], tag: 'happy' },
  { cmds: ['x:7', 'p:-30'], tag: 'think' },
  { cmds: ['x:6'], tag: 'love' }
];
const IDLE_LINES = ["Psst, I'm still here.", 'Remember to drink some water.', 'You are doing great today.', 'Want to hear a song? Just ask.'];
export function idleAction(r1, r2, near, lang = 'en') {
  const a = IDLE[Math.min(IDLE.length - 1, Math.floor(r1 * IDLE.length))];
  const lines = PHRASES[lang] ? PHRASES[lang].idle : IDLE_LINES;
  const line = near ? lines[Math.min(lines.length - 1, Math.floor(r2 * lines.length))] : '';
  return { cmds: a.cmds, tag: a.tag, line };
}


// ---------- website and robot working together ----------
// sync: 'both' | 'web' (website only) | 'robot' (robot only) | 'none'
export const SYNC_OPTIONS = [
  ['both', 'Both react together'],
  ['web', 'Website only'],
  ['robot', 'Robot only'],
  ['none', 'Neither']
];
export const controlsRobot = sync => sync === 'both' || sync === 'robot';   // commands go to the real robot
export const showsFace = sync => sync === 'both' || sync === 'web';          // the face on the page reacts

export const ROBOT_STATES = ['Awake', 'Drowsy', 'Asleep'];
const EVENT_TEXT = {
  touch: 'Someone touched Punte',
  near: 'Someone came close to Punte',
  motion: 'Punte saw movement',
  sound: 'Punte heard a loud sound',
  voice: 'Punte heard a voice',
  wake: 'Punte woke up'
};
// message from the robot (through the server) -> text for the chat log, or '' when it is not an event we know
export const eventText = ev => EVENT_TEXT[ev] || '';

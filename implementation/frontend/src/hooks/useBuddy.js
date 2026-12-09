// All of Punte's behaviour in one place: robot link, camera + faces, talking, voice, chat, memory.
// The views only show what this hook returns.
import { useEffect, useRef, useState } from 'react';
import { api, apiBlob, AuthError } from '../api';
import { LANGS, langOf, inLangOf, wakeFor, speakLang, pickVoice, voiceFor } from '../lib/languages';
import { PHRASES } from '../lib/phrases';
import { askAi } from '../lib/ai';
import { EX, robotCommand, openCommand, smallTalk, greeting, farewell, idleAction, controlsRobot, showsFace, eventText, wakeNames, wakeSplit, systemPrompt, parseReply, keepFacts } from '../lib/commands';

const MODELS = '/vendor/face-api/model/';
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const OPT = () => new window.faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
const GAIN = 35;   // degrees of head turn for a face at the edge of the picture
const SIGN = 1;    // change to -1 if the head turns away from your face
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
const HELLO = { cls: 'bot', text: "Hi! I'm Punte. Type a message or tap the microphone to talk." };

// Some models put their reasoning in <think> tags. It should never be spoken.
const noThinking = raw => String(raw).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/^[\s\S]*<\/think>/i, '').trim();

export function useBuddy({ S, onLoggedOut }) {
  const [robot, setRobot] = useState(null);            // null = unknown, true = online, false = offline
  const [face, setFace] = useState(0);                 // which expression is shown
  const [badge, setBadge] = useState('Idle');
  const [messages, setMessages] = useState([HELLO]);
  const [who, setWho] = useState('-');
  const [cam, setCam] = useState({ on: false, note: 'Press Connect to start the camera' });
  const [started, setStarted] = useState(false);
  const [mood, setMood] = useState(null);               // the real robot's mood: { expr, state }
  const [head, setHead] = useState({ pan: 0, tilt: 0 }); // head turn shown by the 3D robot on the page
  const [lastEv, setLastEv] = useState(null);          // newest robot sensor event: { text, at }, shown in the robot status card only
  const [robotCam, setRobotCam] = useState(false);       // is the ESP32-CAM connected to the server
  const [viewing, setViewing] = useState(false);         // is the Camera page open
  const [mem, setMem] = useState({ facts: [], chat: [] });
  const [faces, setFaces] = useState([]);
  const [info, setInfo] = useState({ model: '', storage: '' });
  const [listening, setListeningState] = useState(false);
  const [holding, setHolding] = useState(false);
  const [ai, setAi] = useState({ active: '' });             // which AI gave the last answer: 'device' (this computer) | 'server' | ''
  const [models, setModels] = useState([]);                    // models installed in Ollama
  const [modelNote, setModelNote] = useState('');

  // Always holds the newest values, so long-running callbacks (camera loop, microphone) never use old ones.
  const live = useRef({});
  live.current = { S, mem, faces, robot, info };
  const x = useRef({
    ws: null, closing: false, timer: 0, video: null, stream: null, loop: 0,
    cur: undefined, speaking: false, thinking: false, sayId: 0, awakeUntil: 0,
    lastSeen: 0, greetOK: false, lastGreeted: undefined, lastRec: 0, lastSend: 0,
    rec: null, ptt: null, listening: false, mutedUntil: 0, waiting: false, lastSaid: '', voiceNote: false, langNote: false, noVoice: {},
    aiState: { downUntil: 0, note: '' },
    rc: null, frameAt: 0, decoding: false, camOn: false, watching: false,
    lastP: 0, lastAct: Date.now(), lastIdle: 0, lastBye: 0
  }).current;
  const A = useRef({});                                // latest copies of the functions below
  const videoRef = useRef(el => { x.video = el; }).current;   // created once, so React does not reset it
  const robotCanvasRef = useRef(el => { x.rc = el; }).current; // the picture from the robot camera is drawn here

  const msg = (cls, text, url) => setMessages(m => [...m.slice(-150), { cls, text, url }]);
  const log = text => msg('sys', text);
  const idleBadge = () => x.speaking ? 'Speaking' : x.thinking ? 'Thinking' : (x.listening || x.ptt) ? 'Listening' : 'Idle';
  const refreshBadge = () => setBadge(idleBadge());
  const lostLogin = e => { if (e instanceof AuthError) { onLoggedOut(); return true; } return false; };

  // ---------- robot link (through our server) ----------
  const send = s => {
    const w = x.ws, sync = live.current.S.sync;
    if (w && w.readyState === 1 && controlsRobot(sync)) w.send(s);     // the server also checks this
    if (showsFace(sync)) {                                             // the robot shown on the page copies these too
      if (s.startsWith('x:')) setFace(+s.slice(2));
      else if (s.startsWith('p:')) setHead(h => ({ ...h, pan: +s.slice(2) }));
      else if (s.startsWith('h:')) setHead(h => ({ ...h, tilt: +s.slice(2) }));
    }
  };

  function openWs() {
    if (x.ws) return;
    const w = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    x.ws = w;
    w.onopen = () => { x.watching = false; sendView(); sendSync(); sendListen(); };
    w.onmessage = e => {
      if (typeof e.data !== 'string') return drawFrame(e.data);          // a picture from the robot camera
      try {
        const j = JSON.parse(e.data);
        if ('esp' in j) { setRobot(!!j.esp); if (!j.esp) setMood(null); else x.voiceNote = false; }
        if ('cam' in j) setRobotCam(!!j.cam);
        if (j.mood) { setMood(j.mood); if (showsFace(live.current.S.sync)) setFace(j.mood.expr); }   // the face on the page copies the robot
        if (j.note) log(String(j.note).slice(0, 200));                     // the server explains a problem, for example listening is down
        if (j.heard && live.current.S.listenSource === 'robot') A.current.heard(j.heard);   // a sentence the robot's microphone heard
        if (j.ev && showsFace(live.current.S.sync) && eventText(j.ev)) setLastEv({ text: eventText(j.ev), at: Date.now() });
      } catch (err) { /* ignore */ }
    };
    w.onclose = () => {
      x.ws = null; x.watching = false; setRobot(null); setRobotCam(false);
      if (x.closing) return;
      x.timer = setTimeout(openWs, 3000);
      api('status').then(setInfo).catch(lostLogin);    // after a server restart the login is gone: show the login page again
    };
  }

  // Pictures from the ESP32-CAM: drawn on one canvas. The Camera page shows it and face recognition can read it.
  async function drawFrame(blob) {
    if (x.decoding || !x.rc) return;                   // still busy with the last picture: skip this one
    x.decoding = true;
    try {
      const bmp = await createImageBitmap(blob);
      const c = x.rc;
      if (c.width !== bmp.width || c.height !== bmp.height) { c.width = bmp.width; c.height = bmp.height; }
      c.getContext('2d').drawImage(bmp, 0, 0);
      bmp.close(); x.frameAt = Date.now();
    } catch (e) { /* broken picture, skip it */ }
    x.decoding = false;
  }
  function sendListen() {                             // the server tells the robot to send audio only while someone listens through it
    const w = x.ws;
    if (w && w.readyState === 1) w.send(x.listening && live.current.S.listenSource === 'robot' ? 'listen:robot' : 'listen:off');
  }
  function sendSync() {
    const w = x.ws;
    if (w && w.readyState === 1) w.send('sync:' + (live.current.S.sync || 'both'));
  }
  // tell the server whether we want pictures (the camera only sends while someone watches)
  function sendView() {
    const w = x.ws, s = live.current.S;
    const want = viewing || (x.camOn && s.faceSource === 'robot');
    if (!w || w.readyState !== 1 || want === x.watching) return;
    x.watching = want; w.send(want ? 'view:on' : 'view:off');
  }
  // what face recognition looks at: this computer's camera or the robot's camera
  const source = () => live.current.S.faceSource === 'robot' ? x.rc : x.video;
  const sourceReady = () => live.current.S.faceSource === 'robot' ? Date.now() - x.frameAt < 3000 : !!x.video && x.video.readyState >= 2;

  // ---------- saving ----------
  const commitMem = next => {
    setMem(next); live.current.mem = next;
    api('mem', 'PUT', { facts: next.facts, chat: next.chat }).catch(e => { if (!lostLogin(e)) log('Could not save memory: ' + e.message); });
  };
  const commitFaces = async next => {
    try { await api('faces', 'PUT', next); setFaces(next); live.current.faces = next; return true; }
    catch (e) { if (!lostLogin(e)) log('Could not save faces: ' + e.message); return false; }
  };

  // ---------- start / stop ----------
  useEffect(() => {
    x.closing = false; openWs();
    (async () => {
      try {
        const [m, f, s] = await Promise.all([api('mem'), api('faces'), api('status')]);
        setMem({ facts: [], chat: [], ...m }); setFaces(f); setInfo(s);
      } catch (e) { if (!lostLogin(e)) log('Could not load saved data: ' + e.message); }
    })();
    return () => {
      x.closing = true; clearTimeout(x.timer);
      if (x.ws) { x.ws.close(); x.ws = null; }
      stopCamera(); stopListening(); pttStop();
    };
  }, []);

  useEffect(() => {                                   // a new AI choice gets a fresh start
    x.aiState.downUntil = 0; x.aiState.note = '';
  }, [S.aiWhere, S.localModel, S.ol]);

  useEffect(() => { if (x.listening) stopListening(); }, [S.mode, S.mic, S.listenSource]);   // changing the voice mode turns the microphone off
  useEffect(() => { refreshBadge(); }, [listening, holding]);
  useEffect(() => {                                   // head follows the mouse
    if (S.lookAt !== 'mouse') return;
    const move = e => aim((e.clientX / innerWidth - 0.5) * 120);
    addEventListener('mousemove', move);
    return () => removeEventListener('mousemove', move);
  }, [S.lookAt]);
  useEffect(() => {                                   // something small and fun when it is quiet
    const t = setInterval(() => {
      const now = Date.now();
      if (!x.started || !live.current.S.idle || x.speaking || x.thinking || x.ptt) return;
      if (now - x.lastAct < 180000 || now - x.lastIdle < 120000) return;
      x.lastIdle = now;
      const a = idleAction(Math.random(), Math.random(), now - x.lastSeen < 180000, langOf(live.current.S));
      a.cmds.forEach(c => A.current.send(c));
      if (a.line) A.current.say(a.line, a.tag);
    }, 15000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {                                   // the choice is also told to the server, which holds back the commands
    sendSync();
    if (!showsFace(S.sync)) setFace(0);
  }, [S.sync]);
  useEffect(() => { sendView(); }, [viewing, started, cam.on, S.faceSource]);
  useEffect(() => { if (x.camOn) { stopCamera(); startCamera(); } }, [S.faceSource]);   // other camera chosen: restart

  // ---------- camera + faces ----------
  async function loadModels() {
    const f = window.faceapi;
    if (!f) throw new Error('face library not loaded');
    if (f.nets.faceRecognitionNet.isLoaded) return;
    // Use the graphics card when the browser has one; otherwise fall back to the plain CPU mode (slower, but works everywhere).
    if (!(await f.tf.setBackend('webgl').catch(() => false))) await f.tf.setBackend('cpu');
    await f.tf.ready();
    await Promise.all([f.nets.tinyFaceDetector.loadFromUri(MODELS), f.nets.faceLandmark68Net.loadFromUri(MODELS), f.nets.faceRecognitionNet.loadFromUri(MODELS)]);
  }

  async function startCamera() {
    try {
      setCam({ on: false, note: 'Starting camera...' });
      await loadModels();
      if (live.current.S.faceSource === 'robot') {
        x.camOn = true; setCam({ on: true, note: '' });
        runLoop();
        return;
      }
      const s = await navigator.mediaDevices.getUserMedia({ video: true });
      x.stream = s; x.camOn = true;
      const V = x.video; V.srcObject = s; await V.play().catch(() => {});
      setCam({ on: true, note: '' });
      runLoop();
    } catch (e) { x.camOn = false; setCam({ on: false, note: 'Camera unavailable' }); log('Camera unavailable: ' + e.message + ' (allow the camera, and use https)'); }
  }
  function stopCamera() {
    x.loop++;
    if (x.stream) x.stream.getTracks().forEach(t => t.stop());
    x.stream = null; x.camOn = false; if (x.video) x.video.srcObject = null;
    x.cur = undefined; setWho('-'); setCam({ on: false, note: 'Camera is off' });
  }

  // The head turns to an angle (not step by step), because the camera does not move with the head.
  function aim(angle) {
    const now = Date.now();
    if (Math.abs(angle - x.lastP) < 6 || now - x.lastSend < 250) return;
    x.lastSend = now; x.lastP = Math.round(angle);
    A.current.send('p:' + x.lastP);
  }

  function runLoop() {
    const id = ++x.loop;
    const tick = async () => {
      if (id !== x.loop) return;
      const V = source();
      try {
        if (V && sourceReady()) {
          const d = await window.faceapi.detectSingleFace(V, OPT());
          const now = Date.now(), { S: s } = live.current;
          if (d) {
            if (now - x.lastSeen > (+s.away || 2) * 60000) x.greetOK = true;   // away long enough: greet again
            x.lastSeen = now;
            const b = d.box, err = (b.x + b.width / 2) / (V.videoWidth || V.width) - 0.5;
            if (s.lookAt === 'face') aim(err * 2 * GAIN * (showsFace(s.sync) ? -SIGN : SIGN));   // the camera picture is not mirrored: the robot on the page turns the other way
            if (now - x.lastRec > 3000) { x.lastRec = now; await A.current.recognize(); }
          } else {
            if (s.lookAt === 'face' && x.lastP !== 0 && now - x.lastSeen > 6000) { x.lastP = 0; A.current.send('p:0'); }   // nobody there: look straight again
            if (x.cur !== undefined && now - x.lastRec > 8000) {
              if (x.cur && s.bye && now - x.lastBye > 60000) { x.lastBye = now; A.current.say(farewell(x.cur, new Date().getHours(), langOf(live.current.S)), 'happy'); }
              x.cur = undefined; setWho('-');
            }
          }
        }
      } catch (e) { /* skip this picture */ }
      if (id === x.loop) requestAnimationFrame(tick);
    };
    tick();
  }

  async function recognize() {
    if (!sourceReady()) return;
    const f = await window.faceapi.detectSingleFace(source(), OPT()).withFaceLandmarks().withFaceDescriptor();
    if (!f) return;
    let best = null, bd = 0.5;
    for (const p of live.current.faces) {
      const d = window.faceapi.euclideanDistance(p.d, f.descriptor);
      if (d < bd) { bd = d; best = p.n; }
    }
    if (best === x.cur) return;
    x.cur = best; setWho(best || 'unknown');
    // Only people who were saved with "Learn face" are greeted. Unknown faces are never saved.
    if (best && live.current.S.greet && (x.greetOK || best !== x.lastGreeted)) {
      x.greetOK = false; x.lastGreeted = best;
      x.lastAct = Date.now();
      A.current.say(greeting(best, new Date().getHours(), langOf(live.current.S)), 'happy');
    }
  }

  // The ONLY place a face is saved: the person presses "Learn face".
  async function learnFace() {
    if (!x.camOn) return alert('Press Connect first so the camera is on.');
    if (!sourceReady()) return alert('No picture from the camera yet.');
    const f = await window.faceapi.detectSingleFace(source(), OPT()).withFaceLandmarks().withFaceDescriptor();
    if (!f) return alert('No face visible. Look at the camera and try again.');
    const name = (prompt('Name for this face?') || '').trim().slice(0, 40);
    if (!name) return;
    const ok = await commitFaces([...live.current.faces, { n: name, d: Array.from(f.descriptor).map(v => +v.toFixed(3)) }]);
    if (ok) { x.cur = name; x.lastGreeted = name; setWho(name); A.current.say(PHRASES[langOf(live.current.S)] ? PHRASES[langOf(live.current.S)].nice(name) : 'Nice to meet you, ' + name, 'happy'); }
  }

  async function deletePerson(name) {
    if (!confirm('Permanently delete the face of "' + name + '"?')) return;
    if (await commitFaces(live.current.faces.filter(p => p.n !== name))) {
      if (x.cur === name) { x.cur = undefined; x.lastGreeted = undefined; setWho('-'); }
      log('Deleted face: ' + name);
    }
  }

  async function connect() {
    if (started) return;
    setStarted(true); x.started = true; x.lastAct = Date.now();
    try { window.speechSynthesis.speak(new SpeechSynthesisUtterance('')); } catch (e) { /* unlocks speech after a click */ }
    if (live.current.S.cam) await startCamera();
    else setCam({ on: false, note: 'Camera is off' });
    log('Ready: ' + live.current.faces.length + ' face samples, ' + live.current.mem.facts.length + ' memories');
    warmLocal(); refreshModels();
  }

  function setCamera(on) { if (!started) return; if (on) startCamera(); else stopCamera(); }

  // ---------- talking ----------
  function say(t, e = 'neutral', url) {
    const id = ++x.sayId, s = live.current.S;
    send('x:' + (EX[e] ?? 0)); msg('bot', t, url); x.lastSaid = norm(t);
    const synth = window.speechSynthesis;             // some browsers have no voice, then the text is only shown
    const code = speakLang(t, langOf(s));             // plain English words keep the English voice
    const lv = live.current;
    const serverHas = (lv.info.voiceLangs || []).includes(code);   // the server can speak this language
    let u = null, v = null;
    if (synth) {
      synth.cancel();
      u = new SpeechSynthesisUtterance(t);
      u.rate = s.rate || 1;
      u.lang = LANGS[code].rec;
      v = pickVoice(synth.getVoices(), code === langOf(s) ? voiceFor(s) : code === 'en' ? ((s.voices && s.voices.en) || s.voice) : '', code);
      if (v) u.voice = v;
    }
    const needsServer = code !== 'en' && !v && serverHas;          // no voice on this computer: the server speaks
    if (code !== 'en' && !v && !serverHas && !x.noVoice[code]) { x.noVoice[code] = true; log('There is no ' + LANGS[code].ai + ' voice on this computer or on the server, so the text is only shown.'); }
    x.speaking = true; refreshBadge(); send('t:1');
    const done = () => {                              // can only run once per sentence, and never gets stuck
      if (id !== x.sayId) return;
      x.speaking = false; x.mutedUntil = Date.now() + 1500;   // short pause, so the microphone does not hear the end of its own voice
      if (x.waiting) { x.waiting = false; x.awakeUntil = Date.now() + 10000; }   // after "Yes?" the answer window starts now
      refreshBadge(); send('t:0');
      setTimeout(() => send('x:0'), 3000);
    };
    const web = () => {                               // the server's voice, played on this computer
      setTimeout(done, 25000);
      apiBlob('voice', { text: t, lang: code }).then(blob => {
        if (id !== x.sayId) return;
        const a = new Audio(URL.createObjectURL(blob));
        a.onended = () => { URL.revokeObjectURL(a.src); done(); };
        a.onerror = done;
        return a.play();
      }).catch(e => {
        if (lostLogin(e)) return;
        if (id === x.sayId) log('The server voice did not work (' + e.message + ').');
        done();
      });
    };
    const laptop = () => {                            // the voice of this computer
      if (needsServer) return web();
      if (!u || (code !== 'en' && !v)) return setTimeout(done, 600 + t.length * 60);
      u.onend = done; u.onerror = done;
      setTimeout(done, 3000 + t.length * 90 / (s.rate || 1));
      synth.speak(u);
    };
    const place = s.voicePlace || 'both';             // 'laptop' | 'robot' | 'both'
    if (place !== 'laptop' && controlsRobot(s.sync) && !x.voiceNote && (!lv.info.voice || !lv.robot)) {   // said once, not for every sentence
      x.voiceNote = true;
      log(!lv.info.voice ? 'The robot voice is off on the server, so this computer speaks.' : 'The robot is offline, so this computer speaks.');
    }
    // the robot speaker can speak English and the languages the server has a voice for (for example Nepali)
    if (place === 'laptop' || !lv.info.voice || !lv.robot || !controlsRobot(s.sync) || (code !== 'en' && !serverHas)) return laptop();
    // the robot's own speaker: the server makes the audio and streams it to the robot
    setTimeout(done, 25000);                          // never stays stuck if the server does not answer
    api('speak', 'POST', { text: t, lang: code }).then(r => {
      if (id === x.sayId && place === 'robot') setTimeout(done, r.ms + 400);
    }).catch(e => {
      if (lostLogin(e)) return;
      if (id === x.sayId) log('Robot voice did not work (' + e.message + ')' + (place === 'robot' ? ', using this computer instead.' : '.'));
      if (id === x.sayId && place === 'robot') laptop();
    });
    if (place === 'both') laptop();
  }

  function openSite(o) {
    const w = window.open(o.url, '_blank');
    if (w) w.opener = null;
    say(o.say, 'happy', o.url);                       // the chat shows an "Open it" link as well
    if (!w) log('The browser blocked the new tab. Click "Open it" above, or allow pop-ups for this site.');
  }

  async function route(text) {
    msg('me', text); x.lastAct = Date.now();
    const inL = inLangOf(live.current.S), outL = langOf(live.current.S);   // the language you speak, the language Punte answers in
    const o = openCommand(text, inL, outL);                      // checked first, so "play music on youtube" is not the robot's own song
    if (o) return openSite(o);
    const c = robotCommand(text, inL, outL);
    if (c) { send(c.cmd); if (c.say) say(c.say); return; }
    const t = smallTalk(text, x.cur, new Date().getHours(), inL, outL);     // hello, bye, thanks and kind words are answered here, without the AI
    if (t) return say(t.say, t.tag);
    await ask(text);
  }

  async function ask(text) {
    if (x.thinking) return log('One moment, I am still thinking about the last question.');   // one question at a time, so answers do not mix
    const { S: s, mem: m } = live.current;
    const chat = [...m.chat, { role: 'user', content: ((x.cur ? x.cur + ': ' : '') + text).slice(0, 1500) }].slice(-12);
    send('x:7'); x.thinking = true; refreshBadge();
    try {
      const language = LANGS[langOf(s)].ai;
      const asked = language === 'English' ? chat : chat.map((c, i) => i === chat.length - 1 ? { ...c, content: c.content + '\n\n(Answer in ' + language + '.)' } : c);   // small models need the reminder next to the question
      const messages = [{ role: 'system', content: systemPrompt(x.cur, m.facts, language) }, ...asked];
      const raw = await askModel(s, messages);
      const r = parseReply(noThinking(raw));
      const next = { facts: [...m.facts, ...keepFacts(text, r.facts, m.facts)].slice(-50), chat: [...chat, { role: 'assistant', content: r.text.slice(0, 1500) }] };
      if (s.remember) commitMem(next); else { setMem({ facts: next.facts, chat: [] }); live.current.mem = { facts: next.facts, chat: [] }; }
      x.thinking = false; say(r.text, r.tag);
    } catch (e) {
      if (!lostLogin(e)) log('AI error: ' + e.message);
      send('x:2'); setTimeout(() => send('x:0'), 4000);   // sad for a moment, then normal again
    } finally { x.thinking = false; refreshBadge(); }
  }

  // ---------- which AI answers ----------
  // "Auto" asks Ollama on this computer first and the server second, so the same page works on a laptop and on a phone.
  const isPhone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);

  async function askModel(s, messages) {
    const out = await askAi({
      where: s.aiWhere, base: s.ol, model: s.localModel, messages, state: x.aiState, skipDevice: isPhone,
      serverChat: async m => (await api('chat', 'POST', { messages: m })).message.content
    });
    if (out.source === 'server' && s.aiWhere === 'auto' && !isPhone && x.aiState.note) log('Ollama on this computer did not answer (' + x.aiState.note + '). The server answers instead.');
    setAi({ active: out.source });
    return out.text;
  }

  // Loads the model into memory on this computer, so the first answer is not slow.
  async function warmLocal() {
    const s = live.current.S;
    if (s.aiWhere === 'server' || (s.aiWhere === 'auto' && isPhone)) return;
    try {
      const r = await fetch(s.ol.replace(/\/$/, '') + '/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(120000),
        body: JSON.stringify({ model: s.localModel, messages: [], keep_alive: '30m' })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
      log('AI on this computer is ready: ' + s.localModel);
    } catch (e) {
      if (s.aiWhere === 'local') log('AI on this computer is not ready (' + s.localModel + '): ' + e.message);
      else log('No Ollama on this computer, so the server will answer.');
    }
  }

  async function refreshModels() {
    const s = live.current.S;
    if (s.aiWhere === 'server' || (s.aiWhere === 'auto' && isPhone)) return;
    try {
      const r = await fetch(s.ol.replace(/\/$/, '') + '/api/tags', { signal: AbortSignal.timeout(5000) });
      const j = await r.json();
      const names = (j.models || []).map(m => m.name).sort();
      setModels(names);
      setModelNote(names.length + ' models found in Ollama.');
    } catch (e) { setModelNote('Could not read the list from Ollama: ' + e.message); }
  }

  // ---------- memory edits ----------
  const addFact = t => { if (t && t.trim()) commitMem({ ...live.current.mem, facts: [...live.current.mem.facts, t.trim().slice(0, 300)].slice(-50) }); };
  const deleteFact = i => commitMem({ ...live.current.mem, facts: live.current.mem.facts.filter((_, k) => k !== i) });
  const clearChat = () => commitMem({ ...live.current.mem, chat: [] });
  const clearAllMemory = () => { if (confirm('Clear all memory?')) commitMem({ facts: [], chat: [] }); };

  // ---------- voice: wake name / always listen / push-to-talk ----------
  const setListening = v => { x.listening = v; setListeningState(v); };

  function makeRec(continuous, onFinal) {
    const r = new SR();
    r.lang = LANGS[inLangOf(live.current.S)].rec; r.continuous = continuous; r.interimResults = false;
    r.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) { const t = e.results[i][0].transcript.trim(); if (t) onFinal(t); }
      }
    };
    r.onerror = e => {
      if (e.error === 'no-speech' || e.error === 'aborted') return;
      const hint = e.error === 'language-not-supported' ? ' (this browser cannot listen in that language, use Chrome)'
        : e.error === 'not-allowed' ? ' (allow the microphone in Chrome)'
        : e.error === 'network' ? ' (voice needs Chrome or Edge and an internet connection; Brave blocks it)'
        : e.error === 'audio-capture' ? ' (no microphone found)' : '';
      log('Microphone error: ' + e.error + hint);
      // These errors do not fix themselves, so stop instead of restarting the microphone again and again.
      if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(e.error) && r === x.rec) { x.rec = null; setListening(false); }
    };
    return r;
  }

  function heard(text) {                              // used by wake-name and always-listen modes
    if (x.speaking || x.thinking || Date.now() < x.mutedUntil) return;   // do not hear the robot's own voice
    const heardText = norm(text);
    if (heardText.length >= 8 && x.lastSaid.includes(heardText)) return;   // that was the end of the robot's own sentence
    const s = live.current.S;
    if (s.mode === 'always') return route(text);
    const { woke, rest } = wakeSplit(text, wakeNames(wakeFor(s)));
    if (woke) {
      if (rest) return route(rest);                   // "Buddy, tell me a joke"
      x.waiting = true;                               // only the name: wait for the question
      return say(PHRASES[langOf(s)] ? PHRASES[langOf(s)].yes : 'Yes?', 'surprised');
    }
    if (Date.now() < x.awakeUntil) { x.awakeUntil = 0; return route(text); }
    log('Ignored: ' + text);                          // shows what was heard, to help you pick a wake name
  }

  function startListening() {
    const r = makeRec(true, t => A.current.heard(t));
    r.onend = () => setTimeout(() => { if (x.rec === r && x.listening) { try { r.start(); } catch (e) { /* already running */ } } }, 300);
    x.rec = r; setListening(true);
    try { r.start(); } catch (e) { log('Could not start the microphone: ' + e.message); }
  }
  function stopListening() {
    const r = x.rec; x.rec = null; setListening(false); sendListen();
    if (r) { try { r.stop(); } catch (e) { /* ignore */ } }
  }

  function toggleListening() {                        // wake / always modes
    if (live.current.S.listenSource === 'robot') {    // the robot's microphone: no browser microphone is needed
      const { info: i, robot: r } = live.current;
      if (!i.ears) return log('The listening engine is off on the server.');
      if (!r) return log('The robot is offline, so its microphone cannot be used.');
      if (x.listening) { stopListening(); return; }
      if (inLangOf(live.current.S) !== 'en') log('The robot microphone understands English only for now.');
      setListening(true); sendListen();
      return log('Listening with the robot - say the wake name first' + (live.current.S.mode === 'always' ? '' : ' (' + wakeFor(live.current.S) + ')'));
    }
    if (!SR) return log('This browser cannot listen. Use Chrome or Edge, or type your message.');
    if (live.current.S.mode === 'push') return log('Push-to-talk mode: hold the microphone button or the Space key.');
    if (x.listening) stopListening(); else { startListening(); log('Listening - mode: ' + live.current.S.mode); }
  }

  function pttStart() {                               // push-to-talk: the microphone is on only while held
    const s = live.current.S;
    if (s.mode !== 'push' || s.listenSource === 'robot' || !s.mic || x.ptt) return;
    if (!SR) return log('This browser cannot listen. Use Chrome or Edge, or type your message.');
    try { window.speechSynthesis.cancel(); } catch (e) { /* no voice in this browser */ }
    const r = makeRec(false, t => A.current.route(t));
    r.onend = () => { x.ptt = null; setHolding(false); };
    x.ptt = r; setHolding(true);
    try { r.start(); } catch (e) { x.ptt = null; setHolding(false); }
  }
  function pttStop() { if (x.ptt) { try { x.ptt.stop(); } catch (e) { /* ignore */ } } }

  useEffect(() => {                                   // Space bar = push-to-talk
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    const down = e => { if (e.code !== 'Space' || e.repeat || typing(e) || live.current.S.mode !== 'push') return; e.preventDefault(); A.current.pttStart(); };
    const up = e => { if (e.code !== 'Space' || typing(e) || live.current.S.mode !== 'push') return; e.preventDefault(); A.current.pttStop(); };
    addEventListener('keydown', down); addEventListener('keyup', up);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); };
  }, []);

  const testVoice = () => say(greeting(x.cur || '', new Date().getHours(), langOf(live.current.S)), 'happy');   // the Test voice button in Settings

  A.current = { send, say, route, heard, recognize, pttStart, pttStop };

  return {
    // state
    robot, robotCam, lastEv, mood, face, head, badge, messages, who, cam, started, mem, faces, info, listening, holding, ai, models, modelNote,
    videoRef, robotCanvasRef, setViewing,
    // actions
    send, say, route, connect, setCamera, learnFace, deletePerson,
    toggleListening, pttStart, pttStop, testVoice, addFact, deleteFact, clearChat, clearAllMemory, refreshModels
  };
}
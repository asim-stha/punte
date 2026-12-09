// settings page: connection, voice, privacy and memory (saved in the browser)
import { useEffect, useState } from 'react';
import Toggle from '../components/Toggle';
import AiStatus from '../components/AiStatus';
import SystemStatus from '../components/SystemStatus';
import { LANGS, langOf, inLangOf, wakeFor, haveVoice, voicesFor, voiceFor } from '../lib/languages';

function useVoices() {
  const [voices, setVoices] = useState([]);
  useEffect(() => {
    const load = () => setVoices(speechSynthesis.getVoices());
    load(); speechSynthesis.onvoiceschanged = load;
    return () => { speechSynthesis.onvoiceschanged = null; };
  }, []);
  return voices;
}

// A list of the models Ollama has, with a way to type any other name.
function ModelPick({ id, label, value, options, onChange }) {
  const [other, setOther] = useState(false);
  const list = [...new Set([value, ...options])].filter(Boolean);
  return <>
    <label htmlFor={id}>{label}</label>
    <select id={id} value={other ? '__other' : value} onChange={e => {
      if (e.target.value === '__other') setOther(true); else { setOther(false); onChange(e.target.value); }
    }}>
      {list.map(m => <option key={m} value={m}>{m}</option>)}
      <option value="__other">Other (type a name)...</option>
    </select>
    {other && <input type="text" aria-label={label + ' name'} value={value} onChange={e => onChange(e.target.value.trim())} />}
  </>;
}

// a card that opens and closes; it remembers what you left open
function Fold({ id, title, tag, children, open = false }) {
  const key = 'punte.fold.' + id;
  const [on, setOn] = useState(() => { try { const v = localStorage.getItem(key); return v === null ? open : v === '1'; } catch { return open; } });
  const flip = () => setOn(v => { try { localStorage.setItem(key, v ? '0' : '1'); } catch { /* storage can be blocked */ } return !v; });
  return (
    <div className="card fold">
      <button type="button" className="foldhead" onClick={flip} aria-expanded={on}>
        <h2>{title}</h2>{tag && <span className="tag">{tag}</span>}<span className="chev" aria-hidden="true">{on ? '▾' : '▸'}</span>
      </button>
      {on && <div className="foldbody">{children}</div>}
    </div>
  );
}

export default function Settings({ b, S, set, onLogout, hidden }) {
  const voices = useVoices();
  const serverLangs = b.info.voiceLangs || [];
  const answer = langOf(S);
  const voiceList = voicesFor(voices, answer);
  const device = S.aiWhere !== 'server';
  const robotMode = S.appMode === 'robot';
  const localList = [...new Set(['llama3.1:8b', 'llama3.2:3b', 'gemma3:4b', ...b.models.filter(m => !/cloud/i.test(m))])];
  return (
    <section className="view g2" hidden={hidden}>
      <SystemStatus S={S} />
      <Fold id="conn" title="Connection and AI" tag={robotMode ? 'Robot mode' : 'Website mode'} open>
        <div className="line"><span className="mu">Server</span><b>{location.host}</b></div>
        {robotMode && <div className="line"><span className="mu">Robot</span><b>{b.robot === null ? 'Checking...' : b.robot ? 'Online' : 'Offline'}</b></div>}
        <label htmlFor="ai">Who answers questions</label>
        <select id="ai" value={S.aiWhere} onChange={e => set({ aiWhere: e.target.value })}>
          <option value="auto">Automatic (best choice)</option>
          <option value="local">This computer only</option>
          <option value="server">The server only</option>
        </select>
        <p className="hint">{S.aiWhere === 'auto' ? 'Tries Ollama on this computer first, then the server.' : S.aiWhere === 'local' ? 'Only Ollama on this computer answers.' : 'Only Ollama on the server answers.'}</p>
        <AiStatus S={S} b={b} />
        {device ? <>
          <label htmlFor="ol">Ollama on this computer</label>
          <input type="text" id="ol" value={S.ol} onChange={e => set({ ol: e.target.value.trim() })} />
          <ModelPick id="lm" label="AI model on this computer" value={S.localModel} options={localList} onChange={v => set({ localModel: v })} />
          <div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={b.refreshModels}>Refresh model list</button></div>
          {b.modelNote && <p className="mu" style={{ fontSize: 13 }}>{b.modelNote}</p>}
          <p className="mu" style={{ fontSize: 13 }}>Ollama must allow this website: set OLLAMA_ORIGINS to this site's address, then restart Ollama. Phones use the server.</p>
        </> : null}
        <div className="line"><span className="mu">AI model on the server</span><b>{b.info.model || '-'}</b></div>
      </Fold>

      <Fold id="lang" title="Language and voice" open>
        <div className="fixed"><span className="mu">Microphone</span><b>{robotMode ? 'Robot' : 'This computer'}</b></div>
        <div className="fixed"><span className="mu">Camera</span><b>{robotMode ? 'Robot' : 'This computer'}</b></div>
        <div className="fixed"><span className="mu">Punte talks on</span><b>{robotMode ? 'Robot speaker' : 'This computer'}</b></div>
        {robotMode && <p className="mu" style={{ fontSize: 13 }}>
          {b.info.ears ? 'Stay within 1 to 2 meters of the robot. Press the microphone button to start. Push-to-talk works like the wake name here.' : 'The listening engine is off on the server.'}
          {!b.info.voice && ' The voice engine is off on the server, so this computer talks.'}
        </p>}
        <label htmlFor="inl">I speak</label>
        <select id="inl" value={inLangOf(S)} onChange={e => set({ inLang: e.target.value })}>
          {Object.entries(LANGS).map(([k, l]) => <option key={k} value={k}>{l.label}</option>)}
        </select>
        <label htmlFor="lang">Punte answers in</label>
        <select id="lang" value={langOf(S)} onChange={e => set({ lang: e.target.value })}>
          {Object.entries(LANGS).filter(([k]) => haveVoice(voices, k, serverLangs) || k === langOf(S)).map(([k, l]) => <option key={k} value={k}>{l.label}{haveVoice(voices, k, serverLangs) ? '' : ' (no voice)'}</option>)}
        </select>
        <p className="hint">The microphone listens in {LANGS[inLangOf(S)].ai}. Punte answers and speaks in {LANGS[langOf(S)].ai}. You can speak English and hear another language. Use Chrome. For good answers in other languages choose a model like gemma3 under "AI model on this computer". The robot microphone is English only for now. Only languages with a real voice are listed for answers.</p>
      </Fold>

      <Fold id="listen" title="Listening">
        <label htmlFor="mode">Voice mode</label>
        <select id="mode" value={S.mode} onChange={e => set({ mode: e.target.value })}>
          <option value="wake">Wake name (say the name first)</option>
          <option value="push">Push-to-talk (hold the button or Space)</option>
          <option value="always">Always listen (no name needed)</option>
        </select>
        {S.mode === 'wake' && <>
          <label htmlFor="wake">Wake name in {LANGS[inLangOf(S)].ai} (separate several with commas)</label>
          <input type="text" id="wake" value={wakeFor(S)} onChange={e => inLangOf(S) === 'en' ? set({ wake: e.target.value }) : set({ wakes: { ...S.wakes, [inLangOf(S)]: e.target.value } })} />
        </>}
      </Fold>

      <Fold id="speak" title="Speaking">
        <label htmlFor="vc">Voice of this computer ({LANGS[answer].ai})</label>
        {voiceList.length ? <>
          <select id="vc" value={voiceFor(S)} onChange={e => set({ voices: { ...S.voices, [answer]: e.target.value } })}>
            <option value="">Best voice (automatic)</option>
            {voiceList.map(v => <option key={v.name} value={v.name}>{v.name}{v.localService ? '' : ' (needs internet)'}</option>)}
          </select>
        </> : <p className="hint">{answer !== 'en' && serverLangs.includes(answer)
          ? 'This computer has no ' + LANGS[answer].ai + ' voice, so the voice of the server speaks it.'
          : 'This computer has no ' + LANGS[answer].ai + ' voice.'}</p>}
        <div className="row" style={{ marginTop: 8 }}><button className="btn" onClick={b.testVoice}>Test voice</button></div>
        <label htmlFor="rt">Speaking speed</label>
        <input type="range" id="rt" min="0.6" max="1.4" step="0.1" value={S.rate} style={{ width: '100%' }} onChange={e => set({ rate: +e.target.value })} />
      </Fold>

      <Fold id="greet" title="Greetings">
        <div className="line">
          <div>Greet people I know<small>Say hello when a known face appears</small></div>
          <Toggle on={S.greet} onChange={v => set({ greet: v })} label="Greet people" />
        </div>
        <div className="line">
          <div>Say goodbye<small>When a known person leaves</small></div>
          <Toggle on={S.bye} onChange={v => set({ bye: v })} label="Say goodbye" />
        </div>
        <div className="line">
          <div>Play when quiet<small>Small fun moves if nobody talks for a while</small></div>
          <Toggle on={S.idle} onChange={v => set({ idle: v })} label="Play when quiet" />
        </div>
        <label htmlFor="away">Greet the same person again after (minutes away)</label>
        <input type="text" id="away" inputMode="numeric" value={S.away} onChange={e => set({ away: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
      </Fold>

      <Fold id="priv" title="Privacy">
        <div className="line"><div>Camera<small>Face tracking and recognition</small></div>
          <Toggle on={S.cam} onChange={v => { set({ cam: v }); b.setCamera(v); }} label="Camera" /></div>
        <div className="line"><div>Microphone<small>Voice input</small></div>
          <Toggle on={S.mic} onChange={v => set({ mic: v })} label="Microphone" /></div>
        <div className="row" style={{ marginTop: 14 }}><button className="btn" onClick={onLogout}>Log out</button></div>
      </Fold>

      <Fold id="mem" title="Memory settings">
        <div className="line"><div>Remember conversations<small>Keep recent chats</small></div>
          <Toggle on={S.remember} onChange={v => set({ remember: v })} label="Remember conversations" /></div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={b.clearChat}>Clear conversations</button>
          <button className="btn" style={{ color: '#F87171' }} onClick={b.clearAllMemory}>Clear all memory</button>
        </div>
      </Fold>
    </section>
  );
}
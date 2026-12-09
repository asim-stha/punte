// A settings card that opens and closes. It remembers what you left open.
import { useState } from 'react';

export default function Fold({ id, title, tag, tagClass = '', children, open = false }) {
  const key = 'punte.fold.' + id;
  const [on, setOn] = useState(() => { try { const v = localStorage.getItem(key); return v === null ? open : v === '1'; } catch { return open; } });
  const flip = () => setOn(v => { try { localStorage.setItem(key, v ? '0' : '1'); } catch { /* storage can be blocked */ } return !v; });
  return (
    <div className={'card fold' + (on ? ' isopen' : '')}>
      <button type="button" className="foldhead" onClick={flip} aria-expanded={on}>
        <h2>{title}</h2>
        {tag && <span className={'foldtag ' + tagClass}>{tag}</span>}
        <span className="chev" aria-hidden="true" />
      </button>
      {on && <div className="foldbody">{children}</div>}
    </div>
  );
}

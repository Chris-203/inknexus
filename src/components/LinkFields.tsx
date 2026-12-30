import { useRef, useState } from 'react';
import { PRESETS } from '../lib/links';

/**
 * Site-name and link fields with the preset site buttons. A preset fills its name and main address,
 * unless a real link was already pasted, in which case only the name changes. `url` is the link it starts with.
 */
export function LinkFields({ url: given = '' }: { url?: string }) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState(given);
  const urlRef = useRef<HTMLInputElement>(null);
  const pick = (name: string, addr: string) => {
    setLabel(name);
    const cur = url.trim();
    if (!cur || PRESETS.some((p) => p[1] === cur)) {
      setUrl(addr);
      urlRef.current?.focus();
    }
  };
  return (
    <>
      <div className="presets">
        {PRESETS.map(([n, u]) => (
          <button key={n} type="button" className="chip" onClick={() => pick(n, u)}>
            {n}
          </button>
        ))}
      </div>
      <label className="fld">
        Site name (optional)
        <input name="label" value={label} onChange={(e) => setLabel(e.target.value)} />
      </label>
      <label className="fld">
        Series or chapter link
        <input ref={urlRef} name="url" type="url" required value={url} onChange={(e) => setUrl(e.target.value)} />
      </label>
    </>
  );
}

import { useRef, useState } from 'react';
import { Sheet, useSheet } from './Sheet';
import { answer, type Ask } from '../lib/ask';

/** Question `q` from `src/lib/ask.ts` in a sheet: a red button that confirms it, or a text box, and Cancel. It answers once it has slid out. */
export function AskSheet({ q }: { q: Ask }) {
  const picked = useRef<string | null>(null);
  const sheet = useSheet(() => answer(q, picked.current));
  const [text, setText] = useState(q.value || '');
  const pick = (a: string) => {
    picked.current = a;
    sheet.close();
  };

  return (
    <Sheet label={q.title} sheet={sheet}>
      <h2>{q.title}</h2>
      {q.text && <p className="hint">{q.text}</p>}
      {q.field ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            pick(text);
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            required
            aria-label={q.field}
            placeholder={q.field}
            onFocus={(e) => {
              // Selected after the tap places the caret, which would otherwise undo it on iPhone, so a paste replaces it all.
              const box = e.currentTarget;
              setTimeout(() => box.select());
            }}
          />
          <button className="btn">{q.action}</button>
        </form>
      ) : (
        <button className="btn danger fill" onClick={() => pick('')}>
          {q.action}
        </button>
      )}
      <button className="btn ghost" onClick={sheet.close}>
        Cancel
      </button>
    </Sheet>
  );
}

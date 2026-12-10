import { useSyncExternalStore } from 'react';
import { createChanges } from './changes';

/** A question in a sheet, in place of the browser's confirm() and prompt(): with `field`, a text box labeled by it, holding `value` to start. */
export type Ask = { title: string; text?: string; action: string; field?: string; value?: string; done: (answer: string | null) => void };

const changes = createChanges();
let open: Ask | null = null;

function ask(q: Omit<Ask, 'done'>): Promise<string | null> {
  return new Promise((done) => {
    // A newer question replaces one still open, which counts as cancelled.
    open?.done(null);
    open = { ...q, done };
    changes.emit();
  });
}

/** Ask the person to confirm a step that cannot be undone, with a red `action` button and Cancel. True once they tap `action`. */
export async function confirmStep(title: string, text: string, action: string): Promise<boolean> {
  return (await ask({ title, text, action })) !== null;
}

/** Ask the person to type or paste text into a box labeled `field`, holding `value` to start: what they entered, or '' when they cancel. */
export async function askText(title: string, field: string, action: string, value = ''): Promise<string> {
  return ((await ask({ title, field, action, value })) ?? '').trim();
}

/** Close question `q` with the person's answer, null for Cancel. */
export function answer(q: Ask, a: string | null) {
  if (open !== q) return;
  open = null;
  changes.emit();
  q.done(a);
}

/** The question open now, if any. */
export function useAsk() {
  return useSyncExternalStore(changes.subscribe, () => open);
}

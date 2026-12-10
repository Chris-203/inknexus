import { answer, askText, confirmStep, useAsk } from './ask';

// useAsk() reads the open question through React; the store's own getter is reached through a stand-in.
vi.mock('react', () => ({ useSyncExternalStore: (_s: unknown, get: () => unknown) => get() }));

describe('ask', () => {
  it('confirms only when the action is tapped', async () => {
    const yes = confirmStep('Remove this series?', 'It leaves My Series.', 'Remove');
    const q = useAsk()!;
    expect(q).toMatchObject({ title: 'Remove this series?', action: 'Remove' });
    answer(q, '');
    expect(await yes).toBe(true);
    expect(useAsk()).toBeNull();

    const no = confirmStep('Turn off sync?', '', 'Turn off');
    answer(useAsk()!, null);
    expect(await no).toBe(false);
  });

  it('gives the typed text trimmed, starts with a given value, and gives nothing on Cancel', async () => {
    const typed = askText('Paste the chapter link', 'Chapter link', 'Use link');
    expect(useAsk()!.field).toBe('Chapter link');
    answer(useAsk()!, '  https://x.example/ch-5 ');
    expect(await typed).toBe('https://x.example/ch-5');

    const filled = askText('Paste the chapter link', 'Chapter link', 'Use link', 'https://x.example/ch-4');
    expect(useAsk()!.value).toBe('https://x.example/ch-4');
    answer(useAsk()!, 'https://x.example/ch-4');
    expect(await filled).toBe('https://x.example/ch-4');

    const cancelled = askText('Paste the chapter link', 'Chapter link', 'Use link');
    answer(useAsk()!, null);
    expect(await cancelled).toBe('');
  });

  it('cancels a question a newer one replaces, and ignores a late answer to it', async () => {
    const first = confirmStep('One?', '', 'Yes');
    const q1 = useAsk()!;
    const second = confirmStep('Two?', '', 'Yes');
    expect(await first).toBe(false);
    answer(q1, '');
    expect(useAsk()!.title).toBe('Two?');
    answer(useAsk()!, '');
    expect(await second).toBe(true);
  });
});

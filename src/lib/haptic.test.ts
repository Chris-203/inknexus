import { haptic } from './haptic';

afterEach(() => vi.unstubAllGlobals());

describe('haptic', () => {
  it('buzzes briefly where the browser can vibrate', () => {
    const vibrate = vi.fn();
    const createElement = vi.fn();
    vi.stubGlobal('navigator', { vibrate });
    vi.stubGlobal('document', { createElement });
    haptic();
    expect(vibrate).toHaveBeenCalledWith(10);
    expect(createElement).not.toHaveBeenCalled();
  });
  it('flips a hidden switch and removes it where it cannot, as on iPhone', () => {
    const input = { type: '', setAttribute: vi.fn() };
    const label = { hidden: false, append: vi.fn(), click: vi.fn(), remove: vi.fn() };
    const append = vi.fn();
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('document', { createElement: (tag: string) => (tag === 'label' ? label : input), head: { append } });
    haptic();
    expect(input.type).toBe('checkbox');
    expect(input.setAttribute).toHaveBeenCalledWith('switch', '');
    expect(label.hidden).toBe(true);
    expect(label.append).toHaveBeenCalledWith(input);
    expect(append).toHaveBeenCalledWith(label);
    expect(label.click).toHaveBeenCalled();
    expect(label.remove).toHaveBeenCalled();
  });
});

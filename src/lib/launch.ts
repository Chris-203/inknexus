/** The longest the launch screen waits for covers, so a slow connection never keeps the app from opening. */
const WAIT = 2500;

let ending = false;

/** Whether a box shows at least partly in a `w` by `h` window. */
export function onScreen(r: { top: number; left: number; bottom: number; right: number }, w: number, h: number): boolean {
  return r.bottom > r.top && r.right > r.left && r.bottom > 0 && r.right > 0 && r.top < h && r.left < w;
}

/**
 * Fade out the launch screen in index.html once the images on screen, such as My Series' covers, have loaded and
 * decoded, or after WAIT, so the app appears whole rather than with covers still filling in. Only the first call counts.
 */
export function endLaunch() {
  const el = document.getElementById('launch');
  if (!el || ending) return;
  ending = true;
  // Hidden by index.html when the page reloads in the same session: no fade to wait for.
  if (document.documentElement.classList.contains('reopened')) return el.remove();
  // Inert ones are laid out but hidden, as My Series' other view and shelves are, and may never load while hidden.
  const shown = [...document.images].filter((img) => !img.closest('[inert]') && onScreen(img.getBoundingClientRect(), innerWidth, innerHeight));
  // A cover that fails to load is ready too: it shows its gray box either way.
  const ready = Promise.all(shown.map((img) => img.decode().catch(() => {})));
  void Promise.race([ready, new Promise((done) => setTimeout(done, WAIT))]).then(() => {
    el.addEventListener('animationend', () => el.remove());
    el.classList.add('out');
  });
}

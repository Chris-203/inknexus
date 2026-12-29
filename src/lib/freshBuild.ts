const RELOADED = 'inknexus-reloaded';

/** Whether the page the site serves now lists build files other than the running script, so a newer version is out. */
export function isOldBuild(page: string, script: string): boolean {
  // A page without build files is not the app, such as a network's sign-in page.
  return /\/assets\/[^"]+\.js"/.test(page) && !page.includes(script);
}

/**
 * Reload once if the browser opened an old copy of the app. When iOS closes the app in the background, coming back can
 * bring the page from its cache without asking the network, however old that copy is. `script` is the running script's path.
 */
export async function leaveOldBuild(script: string) {
  try {
    const res = await fetch('/', { cache: 'no-cache' });
    if (!res.ok) return;
    if (!isOldBuild(await res.text(), script)) return sessionStorage.removeItem(RELOADED);
    // Still old after a reload: stay on it rather than reload forever.
    if (sessionStorage.getItem(RELOADED)) return;
    sessionStorage.setItem(RELOADED, '1');
    location.reload();
  } catch {
    // Offline, or storage is blocked: the copy that opened still works.
  }
}

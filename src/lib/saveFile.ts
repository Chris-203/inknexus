/**
 * Save a file from the app, and say whether it was. On a phone it goes through the share sheet, where Save to Files can
 * put it in iCloud Drive or Google Drive and AirDrop can send it to another device; elsewhere, or when sharing fails, it
 * downloads. False when the share sheet was closed without saving.
 */
export async function saveFile(file: File): Promise<boolean> {
  // Desktop browsers that can share files show a share menu with no plain save, so they download instead.
  const share = matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] });
  if (!share) {
    download(file);
    return true;
  }
  try {
    await navigator.share({ files: [file] });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return false;
    download(file);
  }
  return true;
}

function download(file: File) {
  const u = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = u;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  // Revoking right away can cancel the download on iOS Safari.
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}

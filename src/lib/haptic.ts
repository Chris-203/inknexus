/**
 * A light tap felt in the hand, like iPhone's when a context menu opens. Android and other browsers with
 * `navigator.vibrate` buzz briefly. iPhone Safari has no `vibrate`, but since iOS 18 flipping a switch checkbox plays
 * the system's tap, so a hidden one is flipped and removed. Elsewhere the switch is a plain checkbox and nothing is felt.
 */
export function haptic() {
  if (navigator.vibrate) {
    navigator.vibrate(10);
    return;
  }
  const label = document.createElement('label');
  label.hidden = true;
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.head.append(label);
  // Clicking the label, not the input, is what plays the tap.
  label.click();
  label.remove();
}

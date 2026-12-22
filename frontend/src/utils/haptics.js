/**
 * Lightweight haptic feedback helper for supported touch/mobile devices.
 * Gracefully no-ops on desktop browsers or devices without vibration support.
 */
export function triggerHaptic(type = 'tap') {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    switch (type) {
      case 'heart':
        navigator.vibrate([12, 24, 18]);
        break;
      case 'success':
        navigator.vibrate([15, 30, 15, 30, 22]);
        break;
      case 'soft':
        navigator.vibrate(8);
        break;
      case 'medium':
        navigator.vibrate(20);
        break;
      case 'tap':
      default:
        navigator.vibrate(11);
        break;
    }
  } catch {
    // Ignore permission or browser blocks
  }
}

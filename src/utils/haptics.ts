/**
 * Android Native Haptic Feedback Utility
 * Uses navigator.vibrate for subtle tactile responses on Android devices.
 */
export const triggerHaptic = (type: 'light' | 'medium' | 'heavy' | 'selection' = 'selection') => {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      switch (type) {
        case 'selection':
          navigator.vibrate(8);
          break;
        case 'light':
          navigator.vibrate(16);
          break;
        case 'medium':
          navigator.vibrate(30);
          break;
        case 'heavy':
          navigator.vibrate([25, 40, 30]);
          break;
      }
    } catch {
      // Ignored if device lacks vibration motor or permission is restricted
    }
  }
};

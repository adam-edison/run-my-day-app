const gestures = ['click', 'touchend', 'keydown'] as const;

export function followGestures(onGesture: () => void): void {
  gestures.forEach(gesture => document.addEventListener(gesture, onGesture, { capture: true }));
}

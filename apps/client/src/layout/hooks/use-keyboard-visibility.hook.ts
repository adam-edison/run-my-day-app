import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

export function useKeyboardVisibility() {
  const isShownAtStart = Keyboard.isVisible();
  const [isKeyboardShown, setIsKeyboardShown] = useState(isShownAtStart);

  useEffect(() => {
    const showing = Keyboard.addListener('keyboardDidShow', () => setIsKeyboardShown(true));
    const hiding = Keyboard.addListener('keyboardDidHide', () => setIsKeyboardShown(false));
    return () => {
      showing.remove();
      hiding.remove();
    };
  }, []);

  return { isKeyboardShown };
}

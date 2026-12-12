import { useState } from 'react';
import { type GestureResponderEvent, useWindowDimensions } from 'react-native';

const MENU_GAP = 8;

export function useMenuAnchor() {
  const { width } = useWindowDimensions();
  const [anchor, setAnchor] = useState<{ top: number; right: number } | null>(null);

  return {
    anchor,
    open({ currentTarget }: GestureResponderEvent): void {
      setAnchor({ top: MENU_GAP, right: MENU_GAP });

      if (typeof currentTarget !== 'number' && 'measureInWindow' in currentTarget) {
        currentTarget.measureInWindow((...box: number[]) => {
          const [x = 0, y = 0, buttonWidth = 0, buttonHeight = 0] = box;
          setAnchor({ top: y + buttonHeight + MENU_GAP, right: width - x - buttonWidth });
        });
      }
    },
    close(): void {
      setAnchor(null);
    },
  };
}

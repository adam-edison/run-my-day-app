import { useState } from 'react';
import { type GestureResponderEvent, useWindowDimensions } from 'react-native';

import type { MenuAnchor, MenuTriggerBox } from '../layout.domain';

const MENU_GAP = 8;

export function useMenuAnchor() {
  const { width: windowWidth } = useWindowDimensions();
  const [isOpen, setIsOpen] = useState(false);
  const [trigger, setTrigger] = useState<MenuTriggerBox | null>(null);
  const anchor: MenuAnchor | null =
    trigger === null
      ? null
      : {
          top: trigger.y + trigger.height + MENU_GAP,
          right: windowWidth - trigger.x - trigger.width,
        };

  return {
    isOpen,
    anchor,
    open({ currentTarget }: GestureResponderEvent): void {
      setIsOpen(true);
      setTrigger(null);

      if (typeof currentTarget !== 'number' && 'measureInWindow' in currentTarget) {
        currentTarget.measureInWindow((...box: number[]) => {
          const [x = 0, y = 0, width = 0, height = 0] = box;
          setTrigger({ x, y, width, height });
        });
      }
    },
    close(): void {
      setIsOpen(false);
    },
  };
}

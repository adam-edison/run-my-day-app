import { useState } from 'react';
import { type GestureResponderEvent, useWindowDimensions } from 'react-native';

import type { MenuAnchor, MenuTriggerBox } from '../layout.domain';

const MENU_GAP = 8;

const MENU_MIN_HEIGHT = 160;

export function useMenuAnchor() {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [isOpen, setIsOpen] = useState(false);
  const [trigger, setTrigger] = useState<MenuTriggerBox | null>(null);
  const anchor: MenuAnchor | null =
    trigger === null ? null : toAnchor(trigger, windowWidth, windowHeight);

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

function toAnchor(trigger: MenuTriggerBox, windowWidth: number, windowHeight: number): MenuAnchor {
  const top = trigger.y + trigger.height + MENU_GAP;
  const room = windowHeight - top - MENU_GAP;
  return {
    top,
    right: windowWidth - trigger.x - trigger.width,
    maxHeight: Math.max(room, MENU_MIN_HEIGHT),
  };
}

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
  const side = toSide(trigger, windowWidth);
  const top = trigger.y + trigger.height + MENU_GAP;
  const roomBelow = windowHeight - top - MENU_GAP;
  const roomAbove = trigger.y - MENU_GAP * 2;

  if (roomBelow >= MENU_MIN_HEIGHT || roomBelow >= roomAbove) {
    return { top, ...side, maxHeight: roomBelow };
  }

  return { bottom: windowHeight - trigger.y + MENU_GAP, ...side, maxHeight: roomAbove };
}

function toSide(trigger: MenuTriggerBox, windowWidth: number): Pick<MenuAnchor, 'left' | 'right'> {
  const isInLeftHalf = trigger.x + trigger.width / 2 < windowWidth / 2;
  return isInLeftHalf ? { left: trigger.x } : { right: windowWidth - trigger.x - trigger.width };
}

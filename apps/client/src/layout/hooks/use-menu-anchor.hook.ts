import { useState } from 'react';
import { type GestureResponderEvent, useWindowDimensions } from 'react-native';

import type { MenuAnchor, MenuControls, MenuTriggerBox } from '../layout.domain';
import { keepMenuTrigger } from '../focus-return';
import { toMenuAnchor } from '../menu-position';

export function useMenuAnchor(): MenuControls {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [isOpen, setIsOpen] = useState(false);
  const [trigger, setTrigger] = useState<MenuTriggerBox | null>(null);
  const anchor: MenuAnchor | null =
    trigger === null ? null : toMenuAnchor(trigger, windowWidth, windowHeight);

  return {
    isOpen,
    anchor,
    open({ currentTarget }: GestureResponderEvent): void {
      setIsOpen(true);
      setTrigger(null);
      keepMenuTrigger(currentTarget);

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

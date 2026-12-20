import type { MenuAnchor, MenuPosition, MenuTriggerBox } from './layout.domain';

const MENU_GAP = 8;

export function toMenuAnchor(
  trigger: MenuTriggerBox,
  windowWidth: number,
  windowHeight: number
): MenuAnchor {
  const top = trigger.y + trigger.height + MENU_GAP;

  return {
    top,
    bottom: windowHeight - trigger.y + MENU_GAP,
    roomBelow: windowHeight - top - MENU_GAP,
    roomAbove: trigger.y - MENU_GAP * 2,
    ...toSide(trigger, windowWidth),
  };
}

export function toMenuPosition(anchor: MenuAnchor, menuHeight: number): MenuPosition {
  const { top, bottom, roomBelow, roomAbove, left, right } = anchor;
  const side = left === undefined ? { right } : { left };

  if (menuHeight <= roomBelow || roomBelow >= roomAbove) {
    return { top, ...side, maxHeight: roomBelow };
  }

  return { bottom, ...side, maxHeight: roomAbove };
}

function toSide(trigger: MenuTriggerBox, windowWidth: number): Pick<MenuAnchor, 'left' | 'right'> {
  const isInLeftHalf = trigger.x + trigger.width / 2 < windowWidth / 2;
  return isInLeftHalf ? { left: trigger.x } : { right: windowWidth - trigger.x - trigger.width };
}

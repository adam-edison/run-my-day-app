import type { MenuAnchor, MenuPosition, MenuTriggerBox } from './layout.domain';

const MENU_GAP = 8;

const NARROWEST_MENU = 230;

const WIDEST_FIELD_MENU = 340;

export function toMenuAnchor(
  trigger: MenuTriggerBox,
  windowWidth: number,
  windowHeight: number
): MenuAnchor {
  const top = trigger.y + trigger.height + MENU_GAP;
  const fieldWidth = Math.min(trigger.width, WIDEST_FIELD_MENU);

  return {
    top,
    bottom: windowHeight - trigger.y + MENU_GAP,
    roomBelow: windowHeight - top - MENU_GAP,
    roomAbove: trigger.y - MENU_GAP * 2,
    minWidth: Math.max(NARROWEST_MENU, fieldWidth),
    ...toSide(trigger, windowWidth),
  };
}

export function toMenuPosition(anchor: MenuAnchor, menuHeight: number): MenuPosition {
  const { top, bottom, roomBelow, roomAbove, minWidth, left, right } = anchor;
  const side = left === undefined ? { right } : { left };

  if (menuHeight <= roomBelow || roomBelow >= roomAbove) {
    return { minWidth, top, ...side, maxHeight: roomBelow };
  }

  return { minWidth, bottom, ...side, maxHeight: roomAbove };
}

function toSide(trigger: MenuTriggerBox, windowWidth: number): Pick<MenuAnchor, 'left' | 'right'> {
  const isInLeftHalf = trigger.x + trigger.width / 2 <= windowWidth / 2;
  const rightRoom = windowWidth - trigger.x - trigger.width;
  return isInLeftHalf
    ? { left: Math.max(trigger.x, MENU_GAP) }
    : { right: Math.max(rightRoom, MENU_GAP) };
}

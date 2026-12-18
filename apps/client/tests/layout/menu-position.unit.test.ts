import { describe, expect, it } from 'vitest';

import { toMenuAnchor, toMenuPosition } from '../../src/layout/menu-position';

const statusButton = { x: 241, y: 397, width: 110, height: 36 };

describe('menu position', () => {
  it('measures the room below and above a button on the right of a 393 by 659 screen', () => {
    expect(toMenuAnchor(statusButton, 393, 659)).toEqual({
      top: 441,
      bottom: 270,
      roomBelow: 210,
      roomAbove: 381,
      right: 42,
    });
  });

  it('starts a menu at the left edge of a button on the left half', () => {
    const button = { x: 16, y: 100, width: 120, height: 36 };

    expect(toMenuAnchor(button, 393, 659)).toMatchObject({ left: 16 });
  });

  it('opens below the button when the whole menu fits there', () => {
    const anchor = toMenuAnchor(statusButton, 393, 659);

    expect(toMenuPosition(anchor, 200)).toEqual({ top: 441, right: 42, maxHeight: 210 });
  });

  it('opens above the button when the menu does not fit below and there is more room above', () => {
    const anchor = toMenuAnchor(statusButton, 393, 659);

    expect(toMenuPosition(anchor, 290)).toEqual({ bottom: 270, right: 42, maxHeight: 381 });
  });

  it('stays below the button when the menu does not fit below and there is less room above', () => {
    const button = { x: 241, y: 150, width: 110, height: 36 };
    const anchor = toMenuAnchor(button, 393, 659);

    expect(toMenuPosition(anchor, 600)).toEqual({ top: 194, right: 42, maxHeight: 457 });
  });
});

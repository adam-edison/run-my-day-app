import { describe, expect, it, vi } from 'vitest';

import { toAltArrowMove } from '../../src/form/alt-arrow-move.helpers';

describe('moving a row with Alt and an arrow key', () => {
  it('moves up and down by one row, and in and out by one level', () => {
    const move = vi.fn();
    const indent = vi.fn();
    const onKeyDown = toAltArrowMove(move, indent);

    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft']) {
      const event = Object.assign(new Event('keydown'), { key, altKey: true });
      onKeyDown(event as KeyboardEvent);
    }

    expect(move.mock.calls).toEqual([[-1], [1]]);
    expect(indent.mock.calls).toEqual([[1], [-1]]);
  });

  it('leaves an arrow key without Alt to the page', () => {
    const move = vi.fn();
    const event = Object.assign(new Event('keydown', { cancelable: true }), {
      key: 'ArrowDown',
      altKey: false,
    });

    toAltArrowMove(move)(event as KeyboardEvent);

    expect(move).not.toHaveBeenCalled();
    expect(event.defaultPrevented).toBe(false);
  });
});

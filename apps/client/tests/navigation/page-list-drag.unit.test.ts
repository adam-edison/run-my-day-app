import { describe, expect, it } from 'vitest';

import {
  toEdgeScrollOffset,
  toEdgeScrollSpeed,
  toItemsDuringDrag,
  toRowShift,
  toTargetIndex,
} from '../../src/navigation/page-list-drag.helpers';

describe('page list drag', () => {
  it.each([
    { rowTop: 0, index: 0 },
    { rowTop: 29, index: 0 },
    { rowTop: 31, index: 1 },
    { rowTop: 175, index: 3 },
    { rowTop: -200, index: 0 },
    { rowTop: 900, index: 4 },
  ])('puts a row whose top is at $rowTop in place $index of 5', ({ rowTop, index }) => {
    const target = toTargetIndex({ rowTop, itemHeight: 60, itemCount: 5 });

    expect(target).toBe(index);
  });

  it('moves the rows between the old and the new place up when a row goes down', () => {
    const shifts = [0, 1, 2, 3, 4].map(index => toRowShift(index, 1, 3));

    expect(shifts).toEqual([0, 0, -1, -1, 0]);
  });

  it('moves the rows between the new and the old place down when a row goes up', () => {
    const shifts = [0, 1, 2, 3, 4].map(index => toRowShift(index, 3, 1));

    expect(shifts).toEqual([0, 1, 1, 0, 0]);
  });

  it('scrolls faster nearer an edge, and not at all away from the edges', () => {
    const speeds = [0, 37.5, 75, 300, 525, 562.5, 600, 700].map(pointerY =>
      toEdgeScrollSpeed(pointerY, 600)
    );

    expect(speeds).toEqual([-1000, -500, 0, 0, 0, 500, 1000, 1000]);
  });

  it('stops the scroll at the first and the last row', () => {
    const list = { viewportHeight: 600, contentHeight: 1200, elapsedMilliseconds: 100 };

    const nearTop = toEdgeScrollOffset({ ...list, scrollOffset: 40, pointerY: 0 });
    const nearBottom = toEdgeScrollOffset({ ...list, scrollOffset: 560, pointerY: 600 });
    const inside = toEdgeScrollOffset({ ...list, scrollOffset: 200, pointerY: 600 });

    expect([nearTop, nearBottom, inside]).toEqual([0, 600, 300]);
  });

  it('grows the list when only more items load during a drag', () => {
    const items = toItemsDuringDrag(['a', 'b'], ['a', 'b', 'c'], item => item);

    expect(items).toEqual(['a', 'b', 'c']);
  });

  it('keeps the items from the start of the drag when the loaded items change', () => {
    const reordered = toItemsDuringDrag(['a', 'b'], ['b', 'a', 'c'], item => item);
    const shorter = toItemsDuringDrag(['a', 'b'], ['a'], item => item);

    expect([reordered, shorter]).toEqual([
      ['a', 'b'],
      ['a', 'b'],
    ]);
  });
});

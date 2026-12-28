import { describe, expect, it } from 'vitest';

import { toLabelSpot, toMovedSpot, toPlacedKeys } from '../../src/label/label-spot.helpers';

const height = 46;

const oneLevelTag = { height, level: 1, deepestLevel: 3 };

describe('where a dragged tag goes', () => {
  it('stays in its place and on its level while it barely moves', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'work', level: 1, isClosed: false },
    ];
    const held = { ...oneLevelTag, index: 1, center: 1.5 * height + 5, shift: 4 };

    expect(toLabelSpot(held, others)).toEqual({
      heldIndex: 1,
      index: 1,
      level: 1,
      intoId: null,
      isTooDeep: false,
    });
  });

  it('goes first inside the tag that it is held over, from above and from below', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'work', level: 1, isClosed: false },
    ];
    const overHome = { ...oneLevelTag, index: 1, center: 0.5 * height, shift: 0 };
    const overWork = { ...oneLevelTag, index: 1, center: 2.4 * height, shift: 0 };

    expect(toLabelSpot(overHome, others)).toMatchObject({ index: 1, level: 2, intoId: 'home' });
    expect(toLabelSpot(overWork, others)).toMatchObject({ index: 2, level: 2, intoId: 'work' });
  });

  it('passes a tag when it is moved all the way over it', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'work', level: 1, isClosed: false },
    ];
    const held = { ...oneLevelTag, index: 0, center: 1.9 * height, shift: 0 };

    expect(toLabelSpot(held, others)).toMatchObject({ index: 1, level: 1, intoId: null });
  });

  it('goes one level deeper for each 18 pixels to the right, and at most one level below the tag above', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'garden', level: 2, isClosed: false },
    ];
    const held = { ...oneLevelTag, index: 2, center: 2.5 * height };

    expect(toLabelSpot({ ...held, shift: 0 }, others).level).toBe(1);
    expect(toLabelSpot({ ...held, shift: 18 }, others).level).toBe(2);
    expect(toLabelSpot({ ...held, shift: 36 }, others).level).toBe(3);
    expect(toLabelSpot({ ...held, shift: 90 }, others).level).toBe(3);
  });

  it('goes out of its parent when it is moved to the left at the end of the parent', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'work', level: 1, isClosed: false },
    ];
    const held = { ...oneLevelTag, level: 2, index: 1, center: 1.5 * height, shift: -20 };

    expect(toLabelSpot(held, others)).toMatchObject({ index: 1, level: 1, intoId: null });
  });

  it('stays inside the parent between two tags of the parent, also when it is moved to the left', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'garden', level: 2, isClosed: false },
      { id: 'kitchen', level: 2, isClosed: false },
    ];
    const held = { ...oneLevelTag, level: 2, index: 2, center: 2.5 * height, shift: -60 };

    expect(toLabelSpot(held, others).level).toBe(2);
  });

  it('is too deep between two tags on the third level when it holds a tag itself', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'garden', level: 2, isClosed: false },
      { id: 'beds', level: 3, isClosed: false },
      { id: 'lawn', level: 3, isClosed: false },
    ];
    const held = { height, level: 1, deepestLevel: 2, index: 3, center: 3.5 * height, shift: 0 };

    expect(toLabelSpot(held, others).isTooDeep).toBe(true);
  });

  it('never goes inside a category', () => {
    const others = [
      { id: 'home', level: 1, isClosed: false },
      { id: 'work', level: 1, isClosed: false },
    ];
    const held = { height, level: 1, deepestLevel: 1, index: 1, center: 0.7 * height, shift: 40 };

    expect(toLabelSpot(held, others)).toMatchObject({ level: 1, intoId: null });
  });

  it('settles one row lower than the tag that it is held over', () => {
    const dragged = {
      ...oneLevelTag,
      id: 'calls',
      startIndex: 1,
      others: [{ id: 'home', level: 1, isClosed: false }],
      hiddenIds: [],
    };

    expect(toMovedSpot(dragged, null, { center: 0.5 * height, shift: 0 })).toEqual({
      spot: { heldIndex: 1, index: 1, level: 2, intoId: 'home', isTooDeep: false },
      settleDistance: height,
    });
  });

  it('puts the key of the dragged tag above the tag that is now below it, or last', () => {
    expect(toPlacedKeys(['home', 'work', 'calls'], 'calls', 'work')).toEqual([
      'home',
      'calls',
      'work',
    ]);
    expect(toPlacedKeys(['calls', 'home', 'work'], 'calls', undefined)).toEqual([
      'home',
      'work',
      'calls',
    ]);
  });
});

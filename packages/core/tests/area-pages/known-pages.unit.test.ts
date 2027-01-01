import { describe, expect, it } from 'vitest';

import {
  type AreaMemory,
  emptyAreaMemory,
  toAreaMove,
  withKnownPages,
} from '../../src/area-pages/area-pages';

describe('remembered pages that a new version of the app no longer has', () => {
  it('opens the first page of the part', () => {
    const oldPage = { name: 'songs/index' };
    const memory: AreaMemory = {
      shown: 'Plan',
      areas: { Music: { list: oldPage, pages: [oldPage, { name: 'songs/[id]' }] } },
    };
    const stack = { routes: [{ key: 'a', name: 'tasks/index' }] };

    const known = withKnownPages(memory, ['tasks/index', 'library/index']);
    const move = toAreaMove({ stack, memory: known, area: 'Music', closedKeys: [] });

    expect(move).toEqual({
      type: 'showPages',
      pages: [{ key: 'a', name: 'tasks/index' }, { name: 'library/index' }],
    });
  });

  it('keeps the pages that the app still has', () => {
    const page = { name: 'sounds' };
    const memory: AreaMemory = { shown: 'Music', areas: { Music: { list: page, pages: [page] } } };

    expect(withKnownPages(memory, ['sounds'])).toEqual(memory);
    expect(withKnownPages(emptyAreaMemory, ['sounds'])).toEqual(emptyAreaMemory);
  });
});

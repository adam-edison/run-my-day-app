import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, hasPageBelow, toAreaStack } from '../../src/area-pages/area-pages';

describe('the arrow at the top left', () => {
  it('goes back from a task to the list below it', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'sounds' },
        { key: 'b', name: 'tasks/index' },
        { key: 'c', name: 'tasks/[id]', params: { id: 't1' } },
      ],
    };

    expect(hasPageBelow(stack, emptyAreaMemory)).toBe(true);
    expect(toAreaStack(stack, emptyAreaMemory)).toEqual({
      index: 1,
      routes: [
        { key: 'b', name: 'tasks/index' },
        { key: 'c', name: 'tasks/[id]', params: { id: 't1' } },
      ],
    });
  });

  it('goes back from a step to the page of the run that you opened it from', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', name: 'routines/[id]/run', params: { id: 'r1' } },
        {
          key: 'c',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: { index: 0, routes: [{ key: 's', name: 'steps/[step]' }] },
        },
      ],
    };

    expect(hasPageBelow(stack, emptyAreaMemory)).toBe(true);
  });

  it('never goes back from Tasks to a page of Music', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'sounds' },
        { key: 'b', name: 'tasks/index' },
      ],
    };

    expect(hasPageBelow(stack, emptyAreaMemory)).toBe(false);
  });

  it('goes back from a step to its task', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'sounds' },
        {
          key: 'b',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: {
            index: 1,
            routes: [
              { key: 'i', name: 'index' },
              { key: 's', name: 'steps/[step]' },
            ],
          },
        },
      ],
    };

    expect(hasPageBelow(stack, emptyAreaMemory)).toBe(true);
  });

  it('goes back from Settings to the page below it', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'library/index' },
        { key: 'b', name: 'settings/music-library' },
      ],
    };

    expect(hasPageBelow(stack, emptyAreaMemory)).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, rememberPages, toAreaMove } from '../../src/area-pages/area-pages';

describe('pressing another button', () => {
  it('opens the first page of a part that you have not opened yet', () => {
    const stack = { routes: [{ key: 'a', name: 'index' }] };
    const memory = rememberPages(emptyAreaMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Music', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [{ key: 'a', name: 'index' }, { name: 'library/index' }],
    });
  });

  it.each([
    ['tasks/[id]', 'tasks/index'],
    ['routines/[id]/(editor)', 'routines/index'],
    ['blocks/archived', 'blocks/index'],
  ])('puts the list of %s below it when you opened that page by its address', (name, list) => {
    const page = { key: 'a', name, params: { id: 'x1' } };
    const sounds = { key: 'b', name: 'sounds' };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [page] });
    const stack = { routes: [page, sounds] };
    const memory = rememberPages(planMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [sounds, { name: list }, page],
    });
  });

  it('puts the task below a step that you opened by its address', () => {
    const step = { key: 's', name: 'steps/[step]', params: { id: 't1', step: 's1' } };
    const task = {
      key: 'a',
      name: 'tasks/[id]',
      params: { id: 't1' },
      state: { index: 0, routes: [step] },
    };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [task] });
    const stack = { routes: [task, { key: 'b', name: 'sounds' }] };
    const memory = rememberPages(planMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [
        { key: 'b', name: 'sounds' },
        { name: 'tasks/index' },
        {
          key: 'a',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: {
            index: 1,
            routes: [{ name: 'index', params: { id: 't1', step: 's1' } }, step],
          },
        },
      ],
    });
  });

  it('puts Home below a block that Home remembers alone', () => {
    const block = { key: 'b', name: 'blocks/[id]/(editor)', params: { id: 'b1' } };
    const before = rememberPages(emptyAreaMemory, {
      routes: [{ key: 'a', name: 'index' }, block],
    });
    const homeMemory = rememberPages(before, { routes: [block] });
    const stack = { routes: [block, { key: 'c', name: 'sounds' }] };
    const memory = rememberPages(homeMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Home', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [{ key: 'c', name: 'sounds' }, { name: 'index' }, block],
    });
  });
});

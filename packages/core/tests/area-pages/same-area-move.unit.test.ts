import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, rememberPages, toAreaMove } from '../../src/area-pages/area-pages';

describe('pressing the lit button', () => {
  it('goes back from a step to the list that you came from', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', name: 'routines/[id]/(editor)', params: { id: 'r1' } },
        { key: 'c', name: 'tasks/[id]', params: { id: 't1' } },
      ],
    };

    expect(toAreaMove({ stack, memory: emptyAreaMemory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'goBack',
      count: 2,
    });
  });

  it('stays on the Schedule page', () => {
    const stack = { routes: [{ key: 'a', name: 'schedule' }] };

    expect(toAreaMove({ stack, memory: emptyAreaMemory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'stay',
    });
  });

  it('opens the remembered list after a reload on a routine', () => {
    const routine = { name: 'routines/[id]/(editor)', params: { id: 'r1' } };
    const before = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', ...routine },
      ],
    });
    const stack = { routes: [{ key: 'c', ...routine }] };
    const memory = rememberPages(before, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'openList',
      list: { key: 'a', name: 'routines/index' },
    });
  });

  it('opens Tasks when the app cannot tell which list you came from', () => {
    const stack = { routes: [{ key: 'a', name: 'routines/[id]/(editor)', params: { id: 'r1' } }] };
    const memory = rememberPages(emptyAreaMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'openList',
      list: { name: 'tasks/index' },
    });
  });
});

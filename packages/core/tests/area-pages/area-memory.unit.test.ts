import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, rememberPages } from '../../src/area-pages/area-pages';

describe('the pages that the app remembers', () => {
  it('remembers the list and the step of Plan', () => {
    const step = { key: 's', name: 'steps/[step]', params: { id: 't1', step: 's1' } };
    const stack = {
      routes: [
        { key: 'a', name: 'tasks/index' },
        {
          key: 'b',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: { index: 1, routes: [{ key: 'i', name: 'index' }, step] },
        },
      ],
    };

    expect(rememberPages(emptyAreaMemory, stack)).toEqual({
      shown: 'Plan',
      areas: { Plan: { list: { key: 'a', name: 'tasks/index' }, pages: stack.routes } },
    });
  });

  it('remembers the routine list, and not the page of the running routine', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', name: 'routines/[id]/run', params: { id: 'r1' } },
      ],
    };

    expect(rememberPages(emptyAreaMemory, stack).areas.Plan?.pages).toEqual([
      { key: 'a', name: 'routines/index' },
    ]);
  });

  it('remembers the task, and not the run of that task', () => {
    const stack = {
      routes: [
        {
          key: 'b',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: {
            index: 1,
            routes: [
              { key: 'i', name: 'index' },
              { key: 'r', name: 'run' },
            ],
          },
        },
      ],
    };

    expect(rememberPages(emptyAreaMemory, stack).areas.Plan?.pages).toEqual([
      {
        key: 'b',
        name: 'tasks/[id]',
        params: { id: 't1' },
        state: { index: 0, routes: [{ key: 'i', name: 'index' }] },
      },
    ]);
  });

  it('changes nothing in Settings', () => {
    const memory = rememberPages(emptyAreaMemory, { routes: [{ key: 'a', name: 'sounds' }] });
    const stack = {
      routes: [
        { key: 'a', name: 'sounds' },
        { key: 'b', name: 'settings/index' },
      ],
    };

    expect(rememberPages(memory, stack)).toBe(memory);
  });

  it('keeps the list that you came from after a reload on a routine', () => {
    const memory = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', name: 'routines/[id]/(editor)', params: { id: 'r1' } },
      ],
    });
    const stack = { routes: [{ key: 'c', name: 'routines/[id]/(editor)', params: { id: 'r1' } }] };

    expect(rememberPages(memory, stack).areas.Plan?.list).toEqual({
      key: 'a',
      name: 'routines/index',
    });
  });

  it('forgets the list when you open another page of Plan by its address', () => {
    const memory = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'routines/index' },
        { key: 'b', name: 'routines/[id]/(editor)', params: { id: 'r1' } },
      ],
    });
    const stack = { routes: [{ key: 'c', name: 'tasks/[id]', params: { id: 't1' } }] };

    expect(rememberPages(memory, stack).areas.Plan?.list).toBeNull();
  });
});

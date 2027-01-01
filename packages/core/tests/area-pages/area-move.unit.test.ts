import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, rememberPages, toAreaMove } from '../../src/area-pages/area-pages';

describe('pressing a button that you already used', () => {
  it('moves the open pages of Plan to the top', () => {
    const list = { key: 'a', name: 'tasks/index' };
    const task = { key: 'b', name: 'tasks/[id]', params: { id: 't1' } };
    const sounds = { key: 'c', name: 'sounds' };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [list, task] });
    const stack = { routes: [list, task, sounds] };
    const memory = rememberPages(planMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [sounds, list, task],
    });
  });

  it('opens the remembered pages of Plan again after a reload in Music', () => {
    const list = { key: 'a', name: 'tasks/index' };
    const task = { key: 'b', name: 'tasks/[id]', params: { id: 't1' } };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [list, task] });
    const stack = { routes: [{ key: 'a', name: 'sounds' }] };
    const memory = rememberPages(planMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [
        { key: 'a', name: 'sounds' },
        { name: 'tasks/index' },
        { name: 'tasks/[id]', params: { id: 't1' } },
      ],
    });
  });

  it('closes Settings when you press Plan there', () => {
    const list = { key: 'a', name: 'tasks/index' };
    const sounds = { key: 'b', name: 'sounds' };
    const settings = { key: 'c', name: 'settings/index' };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [list] });
    const memory = rememberPages(planMemory, { routes: [list, sounds] });

    expect(
      toAreaMove({
        stack: { routes: [list, sounds, settings] },
        memory,
        area: 'Plan',
        closedKeys: [],
      })
    ).toEqual({ type: 'showPages', pages: [sounds, list] });
  });

  it('goes back from Settings when you press the part that you opened it from', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'library/index' },
        { key: 'b', name: 'settings/music-library' },
      ],
    };

    expect(toAreaMove({ stack, memory: emptyAreaMemory, area: 'Music', closedKeys: [] })).toEqual({
      type: 'goBack',
      count: 1,
    });
  });

  it('opens a task again that you left without its changes', () => {
    const list = { key: 'a', name: 'tasks/index' };
    const task = { key: 'b', name: 'tasks/[id]', params: { id: 't1' } };
    const stack = { routes: [list, task] };
    const memory = rememberPages(emptyAreaMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Music', closedKeys: ['b'] })).toEqual({
      type: 'showPages',
      pages: [list, { name: 'tasks/[id]', params: { id: 't1' } }, { name: 'library/index' }],
    });
  });

  it('opens a block again for Plan while Home shows the same block', () => {
    const blocks = { key: 'a', name: 'blocks/index' };
    const home = { key: 'c', name: 'index' };
    const block = { key: 'b', name: 'blocks/[id]/(editor)', params: { id: 'b1' } };
    const planMemory = rememberPages(emptyAreaMemory, { routes: [blocks, block] });
    const stack = { routes: [blocks, home, block] };
    const memory = rememberPages(planMemory, stack);

    expect(toAreaMove({ stack, memory, area: 'Plan', closedKeys: [] })).toEqual({
      type: 'showPages',
      pages: [home, block, blocks, { name: 'blocks/[id]/(editor)', params: { id: 'b1' } }],
    });
  });
});

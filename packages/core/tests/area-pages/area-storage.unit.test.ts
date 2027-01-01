import { describe, expect, it } from 'vitest';

import {
  emptyAreaMemory,
  readStoredAreaMemory,
  rememberPages,
  toListPath,
  toStoredAreaMemory,
} from '../../src/area-pages/area-pages';

describe('the saved pages', () => {
  it('reads the pages of the same person without the keys of the old window', () => {
    const memory = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'tasks/index', params: { view: 'v1' } },
        {
          key: 'b',
          name: 'tasks/[id]',
          params: { id: 't1' },
          state: { index: 0, routes: [{ key: 'i', name: 'index' }] },
        },
      ],
    });

    expect(readStoredAreaMemory('user-1', toStoredAreaMemory('user-1', memory))).toEqual({
      shown: 'Plan',
      areas: {
        Plan: {
          list: { name: 'tasks/index', params: { view: 'v1' } },
          pages: [
            { name: 'tasks/index', params: { view: 'v1' } },
            {
              name: 'tasks/[id]',
              params: { id: 't1' },
              state: { index: 0, routes: [{ name: 'index' }] },
            },
          ],
        },
      },
    });
  });

  it('reads nothing that another person saved', () => {
    const memory = rememberPages(emptyAreaMemory, { routes: [{ key: 'a', name: 'sounds' }] });

    expect(readStoredAreaMemory('user-2', toStoredAreaMemory('user-1', memory))).toEqual(
      emptyAreaMemory
    );
  });

  it.each([
    null,
    'not JSON',
    '{"userId":"user-1"}',
    '{"userId":"user-1","memory":{"shown":"Plan","areas":{"Plan":{"list":null,"pages":[]}}}}',
    '{"userId":"user-1","memory":{"shown":"Plan","areas":{"Plan":{"list":null,"pages":[' +
      '{"name":"tasks/[id]","state":{"index":3,"routes":[{"name":"index"}]}}]}}}}',
  ])('reads nothing from the damaged text %s', stored => {
    expect(readStoredAreaMemory('user-1', stored)).toEqual(emptyAreaMemory);
  });
});

describe('the address of a list', () => {
  it.each([
    ['index', '/'],
    ['tasks/index', '/tasks'],
    ['schedule', '/schedule'],
  ])('gives %s the address %s', (name, path) => {
    expect(toListPath({ name })).toBe(path);
  });
});

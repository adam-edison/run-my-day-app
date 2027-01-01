import { describe, expect, it } from 'vitest';

import { emptyAreaMemory, rememberPages, toShownArea } from '../../src/area-pages/area-pages';

describe('the lit button', () => {
  it('lights Plan on the Tasks page', () => {
    const stack = { routes: [{ key: 'a', name: 'tasks/index' }] };

    expect(toShownArea(stack, emptyAreaMemory)).toBe('Plan');
  });

  it('keeps Home lit on a block that you opened from Home', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'index' },
        { key: 'b', name: 'blocks/[id]/(editor)', params: { id: 'b1' } },
      ],
    };

    expect(toShownArea(stack, emptyAreaMemory)).toBe('Home');
  });

  it('lights Plan on a list of Plan that you opened from Home', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'index' },
        { key: 'b', name: 'schedule' },
      ],
    };

    expect(toShownArea(stack, emptyAreaMemory)).toBe('Plan');
  });

  it('lights no button in Settings', () => {
    const stack = {
      routes: [
        { key: 'a', name: 'tasks/index' },
        { key: 'b', name: 'settings/index' },
      ],
    };

    expect(toShownArea(stack, emptyAreaMemory)).toBe('none');
  });

  it('keeps Home lit after a reload on a block that you opened from Home', () => {
    const memory = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'index' },
        { key: 'b', name: 'blocks/[id]/(editor)', params: { id: 'b1' } },
      ],
    });
    const stack = { routes: [{ key: 'c', name: 'blocks/[id]/(editor)', params: { id: 'b1' } }] };

    expect(toShownArea(stack, memory)).toBe('Home');
  });

  it('lights Plan on a block that no part of the app remembers', () => {
    const memory = rememberPages(emptyAreaMemory, {
      routes: [
        { key: 'a', name: 'index' },
        { key: 'b', name: 'blocks/[id]/(editor)', params: { id: 'b1' } },
      ],
    });
    const stack = { routes: [{ key: 'c', name: 'blocks/[id]/(editor)', params: { id: 'b2' } }] };

    expect(toShownArea(stack, memory)).toBe('Plan');
  });
});

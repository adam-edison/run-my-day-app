import { describe, expect, it } from 'vitest';

import { toBackLabel, toPreviousScreen } from '../../src/navigation/back-label';

describe('back label', () => {
  it('names the routine under the open screen', () => {
    const state = {
      index: 1,
      routes: [
        { name: 'routines/[id]/(editor)', params: { id: 'cleaning' } },
        { name: 'tasks/[id]', params: { id: 'wipe' } },
      ],
    };
    const names = new Map([['cleaning', 'Cleaning routine']]);

    const screen = toPreviousScreen(state);

    expect(screen).toEqual({ name: 'routines/[id]/(editor)', id: 'cleaning' });
    expect(toBackLabel(screen, { fallback: 'tasks', names })).toBe('Back to Cleaning routine');
  });

  it('reads the screens inside the only outer screen', () => {
    const state = {
      index: 0,
      routes: [
        {
          name: '__root',
          state: { index: 1, routes: [{ name: 'history/index' }, { name: 'tasks/[id]' }] },
        },
      ],
    };

    const screen = toPreviousScreen(state);

    expect(toBackLabel(screen, { fallback: 'tasks', names: new Map() })).toBe('Back to history');
  });

  it('names the fallback list when no screen is under the open one', () => {
    const screen = toPreviousScreen({ index: 0, routes: [{ name: 'routines/[id]/(editor)' }] });

    expect(screen).toBeNull();
    expect(toBackLabel(screen, { fallback: 'routines', names: new Map() })).toBe(
      'Back to routines'
    );
  });

  it('says only "Back" until the name of the routine is known', () => {
    const screen = { name: 'routines/[id]/(editor)', id: 'cleaning' };

    expect(toBackLabel(screen, { fallback: 'routines', names: new Map() })).toBe('Back');
  });
});

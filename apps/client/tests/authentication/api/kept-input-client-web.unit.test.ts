import { afterEach, describe, expect, it, vi } from 'vitest';

import { KeptInputClient } from '../../../src/authentication/api/kept-input.client.web';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('kept input client of the browser', () => {
  it('reads the drafts that an older version kept with the Inbox status as Ready, and keeps the title "inbox"', () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
    });
    const keptInput = new KeptInputClient();
    keptInput.keep('capture', {
      draft: { title: 'inbox', status: 'inbox' },
      chosenFields: ['status'],
    });
    keptInput.keep('/tasks/a task-changes', {
      saved: { title: 'Pay rent', status: 'inbox' },
      draft: { title: 'Pay the rent', status: 'started' },
    });

    expect(keptInput.read('capture')).toEqual({
      draft: { title: 'inbox', status: 'ready' },
      chosenFields: ['status'],
    });
    expect(keptInput.read('/tasks/a task-changes')).toEqual({
      saved: { title: 'Pay rent', status: 'ready' },
      draft: { title: 'Pay the rent', status: 'started' },
    });
  });
});

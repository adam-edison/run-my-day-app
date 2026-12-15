import { describe, expect, it } from 'vitest';

import { KeptInputClient } from '../../../src/authentication/api/kept-input.client';

describe('kept input client', () => {
  it('gives a kept value back once', () => {
    const keptInput = new KeptInputClient();
    keptInput.keep('/tasks task-title', 'Call the bank');

    const first = keptInput.take('/tasks task-title');
    const second = keptInput.take('/tasks task-title');

    expect(first).toBe('Call the bank');
    expect(second).toBeUndefined();
  });

  it('forgets every kept value when cleared', () => {
    const keptInput = new KeptInputClient();
    keptInput.keep('/tasks task-title', 'Call the bank');
    keptInput.keep('/settings day-and-time-draft', { dayStartsAt: '06:00' });

    keptInput.clear();

    expect(keptInput.take('/tasks task-title')).toBeUndefined();
    expect(keptInput.take('/settings day-and-time-draft')).toBeUndefined();
  });
});

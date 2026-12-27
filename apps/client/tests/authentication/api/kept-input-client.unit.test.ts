import { describe, expect, it } from 'vitest';

import { KeptInputClient } from '../../../src/authentication/api/kept-input.client';

describe('kept input client', () => {
  it('reads a kept value until it is removed', () => {
    const keptInput = new KeptInputClient();
    keptInput.keep('/tasks task-title', 'Call the bank');

    const kept = keptInput.read('/tasks task-title');
    keptInput.remove('/tasks task-title');

    expect(kept).toBe('Call the bank');
    expect(keptInput.read('/tasks task-title')).toBeUndefined();
  });

  it('forgets every kept value when cleared', () => {
    const keptInput = new KeptInputClient();
    keptInput.keep('/tasks task-title', 'Call the bank');
    keptInput.keep('/settings/day-and-time day-and-time-draft', { dayStartsAt: '06:00' });

    keptInput.clear();

    expect(keptInput.read('/tasks task-title')).toBeUndefined();
    expect(keptInput.read('/settings/day-and-time day-and-time-draft')).toBeUndefined();
  });
});

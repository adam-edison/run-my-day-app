import { describe, expect, it, vi } from 'vitest';

import { TabLockClient } from '../../../src/device-data/api/tab-lock.client.web';

describe('tab lock on Web Locks and BroadcastChannel', () => {
  it('gives the device database to the first tab, and asks it to reload when another tab takes over', async () => {
    const reload = vi.fn();
    vi.stubGlobal('window', { location: { reload } });
    const firstStates: string[] = [];
    const secondStates: string[] = [];
    const firstTab = new TabLockClient();
    const secondTab = new TabLockClient();

    firstTab.start(state => firstStates.push(state));
    await vi.waitFor(() => expect(firstStates.at(-1)).toBe('held'));
    secondTab.start(state => secondStates.push(state));
    await vi.waitFor(() => expect(secondStates.at(-1)).toBe('heldElsewhere'));
    secondTab.takeOver();

    await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    expect(firstStates).toEqual(['checking', 'held', 'heldElsewhere']);
    expect(secondStates).toEqual(['checking', 'heldElsewhere']);
    vi.unstubAllGlobals();
  });
});

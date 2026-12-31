import { describe, expect, it } from 'vitest';

import { hasWaitingChange, isChangedAgain } from '../../src/sync/sync';
import type { StoredOutboxEntry } from '../../src/sync/sync.domain';
import { toStepDoneEntry, toTaskSaveEntry } from '../_fixtures/sync/sync-fakes';

const savedRuns: StoredOutboxEntry = {
  id: 'entry-runs',
  change: { type: 'saveRunningDevice', request: { deviceId: 'phone' } },
  refusal: null,
};

describe('changes that wait on the device', () => {
  it('finds a second change of the task, and no change of another task', () => {
    const done = { ...toStepDoneEntry('entry-done', 'dishes', 'step-1'), refusal: null };
    const rename = { ...toTaskSaveEntry('entry-rename', 'dishes', 'Plates'), refusal: null };
    const other = { ...toTaskSaveEntry('entry-other', 'floor', 'Mop'), refusal: null };
    const sent = { sentEntryId: 'entry-done', itemId: 'dishes' };

    expect(isChangedAgain([done, rename], sent)).toBe(true);
    expect(isChangedAgain([done, other], sent)).toBe(false);
  });

  it('counts a waiting task change, and not the saved runs or a refused change', () => {
    const rename = { ...toTaskSaveEntry('entry-rename', 'dishes', 'Plates'), refusal: null };

    expect(hasWaitingChange([savedRuns, rename])).toBe(true);
    expect(hasWaitingChange([savedRuns])).toBe(false);
    expect(hasWaitingChange([{ ...rename, refusal: 'taskLocked' }])).toBe(false);
  });
});

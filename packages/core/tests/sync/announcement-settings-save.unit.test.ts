import { describe, expect, it } from 'vitest';

import { type OutboxEntry, type StoredOutboxEntry, toAcceptance } from '../../src/sync/sync';

describe('a refused save of the free time switch', () => {
  it('is dropped when a newer save of the switch is accepted', () => {
    const refused: StoredOutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000041',
      refusal: 'invalidSettings',
      change: { type: 'saveAnnouncementSettings', request: { announcesFreeTime: false } },
    };
    const accepted: OutboxEntry = {
      id: '5a2b3c4d-0000-4000-8000-000000000042',
      change: { type: 'saveAnnouncementSettings', request: { announcesFreeTime: true } },
    };

    const acceptance = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(acceptance).toEqual({
      removedIds: [accepted.id, refused.id],
      shortened: [],
      requeuedIds: [],
    });
  });
});

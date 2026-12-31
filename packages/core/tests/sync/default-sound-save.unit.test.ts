import { describe, expect, it } from 'vitest';

import { type OutboxEntry, type StoredOutboxEntry, toAcceptance } from '../../src/sync/sync';

const older = '5a2b3c4d-0000-4000-8000-000000000011';
const newer = '5a2b3c4d-0000-4000-8000-000000000012';

describe('a refused save of the default sound after a newer one is accepted', () => {
  it('drops the refused sound when a newer sound is accepted', () => {
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'invalidSound',
      change: { type: 'saveDefaultSound', request: { sound: 'magic' } },
    };
    const accepted: OutboxEntry = {
      id: newer,
      change: { type: 'saveDefaultSound', request: { sound: 'toast' } },
    };

    const acceptance = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(acceptance).toEqual({ removedIds: [newer, older], shortened: [], requeuedIds: [] });
  });

  it('sends the refused sound again when only a newer volume is accepted', () => {
    const refused: StoredOutboxEntry = {
      id: older,
      refusal: 'invalidSound',
      change: { type: 'saveDefaultSound', request: { sound: 'magic' } },
    };
    const accepted: OutboxEntry = {
      id: newer,
      change: { type: 'saveDefaultSound', request: { volume: 40 } },
    };

    const acceptance = toAcceptance([refused, { ...accepted, refusal: null }], accepted);

    expect(acceptance).toEqual({ removedIds: [newer], shortened: [], requeuedIds: [older] });
  });
});

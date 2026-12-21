import { describe, expect, it } from 'vitest';

import { toGroupChanges, toGroupEditAction } from '../../src/activity-log/group-events.helpers';
import { toTask } from '../_fixtures/activity-log/group-task';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const at = '2026-03-02T09:02:00.000Z';

describe('group edit events', () => {
  it('records a new group named Round with 8 loops as one added event', () => {
    const before = toTask([]);
    const after = toTask([{ id: roundId, name: 'Round', loopCount: 8, position: 0 }]);

    const [change] = toGroupChanges(before, after);
    const action = toGroupEditAction([], change!, at);

    expect(action).toEqual({
      type: 'add',
      event: {
        occurredAt: at,
        itemType: 'group',
        itemId: roundId,
        eventType: 'added',
        changes: {
          name: { old: null, new: 'Round' },
          loopCount: { old: null, new: 8 },
        },
      },
    });
  });

  it('records an ungrouped group Round as one deleted event', () => {
    const before = toTask([{ id: roundId, name: 'Round', loopCount: 8, position: 0 }]);
    const after = toTask([]);

    const [change] = toGroupChanges(before, after);
    const action = toGroupEditAction([], change!, at);

    expect(action).toEqual({
      type: 'add',
      event: {
        occurredAt: at,
        itemType: 'group',
        itemId: roundId,
        eventType: 'deleted',
        changes: {
          name: { old: 'Round', new: null },
          loopCount: { old: 8, new: null },
        },
      },
    });
  });

  it('records a rename and a loop change as one edited event', () => {
    const before = toTask([{ id: roundId, name: 'Group 1', loopCount: 1, position: 0 }]);
    const after = toTask([{ id: roundId, name: 'Round', loopCount: 8, position: 0 }]);

    const [change] = toGroupChanges(before, after);
    const action = toGroupEditAction([], change!, at);

    expect(action).toMatchObject({
      type: 'add',
      event: {
        eventType: 'edited',
        changes: {
          name: { old: 'Group 1', new: 'Round' },
          loopCount: { old: 1, new: 8 },
        },
      },
    });
  });

  it('reports no change for a group that stays the same', () => {
    const task = toTask([{ id: roundId, name: 'Round', loopCount: 8, position: 0 }]);

    expect(toGroupChanges(task, task)).toEqual([]);
  });
});

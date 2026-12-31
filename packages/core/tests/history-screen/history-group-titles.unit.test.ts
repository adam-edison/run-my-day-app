import { describe, expect, it } from 'vitest';

import { toStepGroupsFormat } from '../../src/history-screen/history-entry-format.helpers';
import { toEventTitles } from '../../src/history-screen/history-titles.helpers';
import { toTask } from '../_fixtures/activity-log/group-task';

describe('the title of a group event', () => {
  it('names a loop change of "Round" by the name the group has now', () => {
    const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
    const event = {
      id: '1c4f5a6b-7e8d-4f9a-9bc2-3d4e5f607182',
      occurredAt: '2026-03-02T09:02:00.000Z',
      itemType: 'group' as const,
      itemId: roundId,
      eventType: 'edited' as const,
      changes: { loopCount: { old: 8, new: 3 } },
    };
    const task = toTask([{ id: roundId, name: 'Round', loopCount: 3, position: 0 }]);

    const { titles } = toEventTitles([event], [task], []);

    expect(titles.get(event.id)).toBe('Round');
  });

  it('names both groups of a step in a group inside a group, with the outer one first', () => {
    const [stepId, roundId, setId] = ['work-id', 'round-id', 'set-id'];
    const titles = new Map([
      [stepId, 'Work'],
      [roundId, 'Round'],
      [setId, 'Set'],
    ]);

    const toStepGroups = toStepGroupsFormat(titles);

    expect(toStepGroups([{ stepId, groupId: roundId, outerGroupId: setId }])).toEqual(
      toStepGroupsFormat(new Map([[stepId, 'Work (Set › Round)']]))([{ stepId, groupId: null }])
    );
  });
});

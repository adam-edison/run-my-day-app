import { describe, expect, it } from 'vitest';

import { toEditEventAction } from '../../src/activity-log/edit-merging.helpers';
import { toGroupChanges, toGroupEditAction } from '../../src/activity-log/group-events.helpers';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';
import { toTabata } from '../_fixtures/activity-log/tabata-session';

const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const work = { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Work' };
const rest = { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Rest' };
const setBreak = { id: '9b3e4f5a-6d7c-4e8f-8ab1-2c3d4e5f6071', title: 'Set break' };

describe('the events of one editing session on "Tabata"', () => {
  it('merges making, renaming, and looping "Round" into one added event at 09:02', () => {
    const steps = [
      { ...work, groupId: roundId },
      { ...rest, groupId: roundId },
      { ...setBreak, groupId: null },
    ];
    const plain = toTabata(
      [],
      [work, rest, setBreak].map(step => ({ ...step, groupId: null }))
    );
    const grouped = toTabata([{ id: roundId, name: 'Group 1', loopCount: 1, position: 0 }], steps);
    const renamed = toTabata([{ id: roundId, name: 'Round', loopCount: 1, position: 0 }], steps);
    const looped = toTabata([{ id: roundId, name: 'Round', loopCount: 8, position: 0 }], steps);
    const eventId = '1c4f5a6b-7e8d-4f9a-9bc2-3d4e5f607182';

    const [made] = toGroupChanges(plain, grouped);
    const first = toGroupEditAction([], made!, '2026-03-02T09:00:00.000Z');
    const firstEvents = first.type === 'add' ? [{ ...first.event, id: eventId }] : [];
    const [rename] = toGroupChanges(grouped, renamed);
    const second = toGroupEditAction(firstEvents, rename!, '2026-03-02T09:01:00.000Z');
    const secondEvents = second.type === 'replace' ? [second.event] : [];
    const [loopChange] = toGroupChanges(renamed, looped);
    const last = toGroupEditAction(secondEvents, loopChange!, '2026-03-02T09:02:00.000Z');

    expect(last).toEqual({
      type: 'replace',
      event: {
        id: eventId,
        occurredAt: '2026-03-02T09:02:00.000Z',
        itemType: 'group',
        itemId: roundId,
        eventType: 'added',
        changes: { name: { old: null, new: 'Round' }, loopCount: { old: null, new: 8 } },
      },
    });
  });

  it('records moving "Round" into "Set" as one task edit that names both groups', () => {
    const setId = '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e';
    const steps = [
      { ...work, groupId: roundId },
      { ...rest, groupId: roundId },
      { ...setBreak, groupId: setId },
    ];
    const round = { id: roundId, name: 'Round', loopCount: 8, position: 0 };
    const apart = toTabata([round, { id: setId, name: 'Set', loopCount: 3, position: 2 }], steps);
    const nested = toTabata(
      [
        { id: setId, name: 'Set', loopCount: 3, position: 0 },
        { ...round, parentGroupId: setId },
      ],
      steps
    );

    const events = toTaskEditedEvents(apart, nested, '2026-03-02T11:00:00.000Z');

    expect(toGroupChanges(apart, nested)).toEqual([]);
    expect(events).toMatchObject([
      {
        changes: {
          stepGroups: {
            old: [
              { stepId: work.id, groupId: roundId },
              { stepId: rest.id, groupId: roundId },
              { stepId: setBreak.id, groupId: setId },
            ],
            new: [
              { stepId: work.id, groupId: roundId, outerGroupId: setId },
              { stepId: rest.id, groupId: roundId, outerGroupId: setId },
              { stepId: setBreak.id, groupId: setId },
            ],
          },
        },
      },
    ]);
  });

  it('records ungrouping "Round" inside "Set" as a deleted group and one task edit', () => {
    const setId = '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e';
    const set = { id: setId, name: 'Set', loopCount: 3, position: 0 };
    const round = { id: roundId, name: 'Round', loopCount: 8, position: 0, parentGroupId: setId };
    const nested = toTabata(
      [set, round],
      [
        { ...work, groupId: roundId },
        { ...setBreak, groupId: setId },
      ]
    );
    const ungrouped = toTabata(
      [set],
      [work, setBreak].map(step => ({ ...step, groupId: setId }))
    );

    const groupChanges = toGroupChanges(nested, ungrouped);
    const actions = groupChanges.map(change =>
      toGroupEditAction([], change, '2026-03-02T11:00:00.000Z')
    );
    const events = toTaskEditedEvents(nested, ungrouped, '2026-03-02T11:00:00.000Z');

    expect(actions).toMatchObject([
      { type: 'add', event: { itemType: 'group', itemId: roundId, eventType: 'deleted' } },
    ]);
    expect(events).toMatchObject([
      {
        changes: {
          stepGroups: {
            old: [
              { stepId: work.id, groupId: roundId, outerGroupId: setId },
              { stepId: setBreak.id, groupId: setId },
            ],
            new: [
              { stepId: work.id, groupId: setId },
              { stepId: setBreak.id, groupId: setId },
            ],
          },
        },
      },
    ]);
  });

  it('merges grouping two steps and moving "Set break" in into one task edit at 09:03', () => {
    const groups = [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }];
    const plainSteps = [work, rest, setBreak].map(step => ({ ...step, groupId: null }));
    const allGrouped = [work, rest, setBreak].map(step => ({ ...step, groupId: roundId }));
    const plain = toTabata([], plainSteps);
    const grouped = toTabata(groups, [...allGrouped.slice(0, 2), { ...setBreak, groupId: null }]);
    const moved = toTabata(groups, allGrouped);

    const [grouping] = toTaskEditedEvents(plain, grouped, '2026-03-02T09:00:00.000Z');
    const first = toEditEventAction([], [grouping!]);
    const [whole] = toTaskEditedEvents(plain, moved, '2026-03-02T09:03:00.000Z');
    const opened =
      first.type === 'add' && first.event.itemType === 'task' && first.event.eventType === 'edited'
        ? [{ ...first.event, id: '2d5a6b7c-8f9e-4a0b-8cd3-4e5f60718293' }]
        : [];
    const last = toEditEventAction(
      opened,
      toTaskEditedEvents(grouped, moved, '2026-03-02T09:03:00.000Z')
    );

    expect(opened).toHaveLength(1);
    expect(last).toEqual({
      type: 'replace',
      event: { ...whole, id: '2d5a6b7c-8f9e-4a0b-8cd3-4e5f60718293' },
    });
  });
});

import { describe, expect, it } from 'vitest';

import { toEditEventAction, toOpenEditEvents } from '../../src/activity-log/edit-merging.helpers';

describe('choosing what a task edit does to the activity log', () => {
  it("keeps the visit's event open only while it is the task's latest event and under 5 minutes old", () => {
    const event = {
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };
    const editEventId = '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';

    expect(
      toOpenEditEvents({ latestEvents: [event], editEventId, now: '2026-12-10T10:05:00.000Z' })
    ).toEqual([event]);
    expect(
      toOpenEditEvents({ latestEvents: [event], editEventId, now: '2026-12-10T10:05:01.000Z' })
    ).toEqual([]);
    expect(
      toOpenEditEvents({
        latestEvents: [event],
        editEventId: null,
        now: '2026-12-10T10:01:00.000Z',
      })
    ).toEqual([]);
  });

  it('adds the edit when no event is open, and does nothing when nothing changed', () => {
    const edit = {
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };

    expect(toEditEventAction([], [edit])).toEqual({ type: 'add', event: edit });
    expect(toEditEventAction([], [])).toEqual({ type: 'none' });
  });

  it('replaces the open event with the merged changes at the time of the last edit', () => {
    const openEvent = {
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };
    const edit = {
      occurredAt: '2026-12-10T10:03:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay the rent', new: 'Pay December rent' } },
    };

    expect(toEditEventAction([openEvent], [edit])).toEqual({
      type: 'replace',
      event: {
        ...openEvent,
        occurredAt: '2026-12-10T10:03:00.000Z',
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
    });
  });

  it('deletes the open event when the edit undoes it, and keeps it when nothing changed', () => {
    const openEvent = {
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { due: { old: null, new: { time: null, date: '2026-12-18', isOptional: false } } },
    };
    const edit = {
      occurredAt: '2026-12-10T10:03:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { due: { old: { date: '2026-12-18', time: null, isOptional: false }, new: null } },
    };

    expect(toEditEventAction([openEvent], [edit])).toEqual({
      type: 'delete',
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    });
    expect(toEditEventAction([openEvent], [])).toEqual({
      type: 'keep',
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    });
  });

  it('records a 10:00 rename and a 10:03 rename with a due date as one edit event at 10:03', () => {
    const openEvent = {
      id: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: { title: { old: 'Pay rent', new: 'Pay the rent' } },
    };
    const edit = {
      occurredAt: '2026-12-10T10:03:00.000Z',
      itemType: 'task' as const,
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited' as const,
      changes: {
        title: { old: 'Pay the rent', new: 'Pay December rent' },
        due: { old: null, new: { date: '2026-12-18', time: null, isOptional: false } },
      },
    };
    const openEvents = toOpenEditEvents({
      latestEvents: [openEvent],
      editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      now: '2026-12-10T10:03:00.000Z',
    });

    expect(toEditEventAction(openEvents, [edit])).toEqual({
      type: 'replace',
      event: {
        ...openEvent,
        occurredAt: '2026-12-10T10:03:00.000Z',
        changes: {
          title: { old: 'Pay rent', new: 'Pay December rent' },
          due: { old: null, new: { date: '2026-12-18', time: null, isOptional: false } },
        },
      },
    });
  });
});

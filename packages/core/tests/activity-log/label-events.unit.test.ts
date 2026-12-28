import { describe, expect, it } from 'vitest';

import { toLabelEvents } from '../../src/activity-log/label-events.helpers';
import { mergeTaskEditedChanges } from '../../src/activity-log/task-edit-changes.helpers';
import { toTaskSavedEvents } from '../../src/activity-log/task-events.helpers';
import {
  gardenId,
  gardenWateringId,
  homeId,
  newId,
  toTag,
  workId,
  workPlanningId,
} from '../_fixtures/label/labels';
import { toViewTask } from '../_fixtures/task-view/view-tasks';

const garden = toTag(gardenId, 'Garden');
const watering = toTag(gardenWateringId, 'Watering');
const occurredAt = '2026-12-16T11:00:00.000Z';
const event = { occurredAt, itemType: 'tag', itemId: gardenWateringId };

describe('the tags in the edit event of a task', () => {
  it('says none -> Watering after Garden and Watering are added, and Garden is removed', () => {
    const labels = [garden, watering];
    const none = toViewTask({ title: 'Water plants', tagIds: [] });
    const both = { ...none, tagIds: [gardenId, gardenWateringId] };
    const one = { ...none, tagIds: [gardenWateringId] };

    const [first] = toTaskSavedEvents({
      before: none,
      after: both,
      labels,
      occurredAt: '2026-12-16T10:00:00.000Z',
    });
    const [second] = toTaskSavedEvents({
      before: both,
      after: one,
      labels,
      occurredAt: '2026-12-16T10:01:00.000Z',
    });
    const merged = mergeTaskEditedChanges(
      { tags: { old: [], new: ['Garden', 'Watering'] } },
      { tags: { old: ['Garden', 'Watering'], new: ['Watering'] } }
    );

    expect(first?.changes).toEqual({ tags: { old: [], new: ['Garden', 'Watering'] } });
    expect(second?.changes).toEqual({ tags: { old: ['Garden', 'Watering'], new: ['Watering'] } });
    expect(merged).toEqual({ tags: { old: [], new: ['Watering'] } });
  });
});

describe('two tags with the same name in the edit event of a task', () => {
  it('says Work › Planning -> Home › Planning after one replaces the other', () => {
    const labels = [
      toTag(workId, 'Work'),
      toTag(workPlanningId, 'Planning', { parentId: workId }),
      toTag(homeId, 'Home'),
      toTag(newId, 'Planning', { parentId: homeId }),
    ];
    const before = toViewTask({ title: 'Plan the week', tagIds: [workPlanningId] });
    const after = { ...before, tagIds: [newId] };

    const [edited] = toTaskSavedEvents({ before, after, labels, occurredAt });

    expect(edited?.changes).toEqual({
      tags: { old: ['Work › Planning'], new: ['Home › Planning'] },
    });
  });
});

describe('the events of a tag', () => {
  it('has one edit event when Watering is renamed to "Plants"', () => {
    const events = toLabelEvents(watering, { ...watering, name: 'Plants' }, occurredAt);

    const changes = { name: { old: 'Watering', new: 'Plants' } };
    expect(events).toEqual([{ ...event, eventType: 'edited', changes }]);
  });

  it('has one event for an add and one for a delete, and none for a new color', () => {
    const added = toLabelEvents(undefined, watering, occurredAt);
    const deleted = toLabelEvents(watering, undefined, occurredAt);
    const recolored = toLabelEvents(watering, { ...watering, color: 'red' }, occurredAt);

    expect(added).toEqual([
      { ...event, eventType: 'added', changes: { name: { old: null, new: 'Watering' } } },
    ]);
    expect(deleted).toEqual([
      { ...event, eventType: 'deleted', changes: { name: { old: 'Watering', new: null } } },
    ]);
    expect(recolored).toEqual([]);
  });
});

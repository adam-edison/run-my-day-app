import { describe, expect, it } from 'vitest';

import { toDraftQuery, toShownQuery } from '../../src/task-view-picker/task-view-picker';
import { gardenId, homeId, toCategory, toTag, workId } from '../_fixtures/label/labels';
import { startPicker } from '../_fixtures/task-view/label-view-picker';

const home = toTag(homeId, 'Home');

const garden = toTag(gardenId, 'Garden');

const work = toCategory(workId, 'Work');

describe('a category or a tag as a view', () => {
  it('shows the tasks with the tag Home after Home is chosen', () => {
    const actor = startPicker();
    actor.send({ type: 'labelsLoaded', labels: [work, home] });

    actor.send({ type: 'viewChosen', id: homeId });

    expect(toShownQuery(actor.getSnapshot().context).query.filter).toEqual({
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'tags', operator: 'isAnyOf', value: [homeId] }],
    });
    actor.stop();
  });

  it('shows the tasks in the category Work after Work is chosen', () => {
    const actor = startPicker();
    actor.send({ type: 'labelsLoaded', labels: [work, home] });

    actor.send({ type: 'viewChosen', id: workId });

    expect(toShownQuery(actor.getSnapshot().context).query.filter.conditions).toEqual([
      { type: 'condition', property: 'category', operator: 'isAnyOf', value: [workId] },
    ]);
    actor.stop();
  });

  it('shows All tasks when the chosen tag is deleted', () => {
    const actor = startPicker();
    actor.send({ type: 'labelsLoaded', labels: [home, garden] });
    actor.send({ type: 'viewChosen', id: homeId });

    actor.send({ type: 'labelsLoaded', labels: [garden] });

    expect(actor.getSnapshot().context.chosenViewId).toBeNull();
    expect(toShownQuery(actor.getSnapshot().context).isQueried).toBe(false);
    actor.stop();
  });

  it('takes a deleted tag out of a filter that is not saved, and keeps the other tag', () => {
    const actor = startPicker();
    actor.send({ type: 'labelsLoaded', labels: [home, garden] });
    actor.send({ type: 'viewChosen', id: homeId });
    actor.send({
      type: 'filterEdited',
      edit: {
        type: 'conditionChanged',
        place: { groupPath: [], index: 0 },
        change: { type: 'value', value: [homeId, gardenId] },
      },
    });

    actor.send({ type: 'labelsLoaded', labels: [home] });

    expect(toDraftQuery(actor.getSnapshot().context).filter.conditions).toEqual([
      { type: 'condition', property: 'tags', operator: 'isAnyOf', value: [homeId] },
    ]);
    actor.stop();
  });
});

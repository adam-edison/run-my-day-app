import { describe, expect, it } from 'vitest';

import { toTaskLabels } from '../../src/label/label';
import {
  saveOnServer as save,
  toTwoDeviceStep as toStep,
  toTwoDeviceTask as toTask,
} from '../_fixtures/sync/two-device-task';

const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const gardenId = 'a1b2c3d4-0000-4000-8000-000000000004';
const wateringId = 'a1b2c3d4-0000-4000-8000-000000000005';
const homeId = 'a1b2c3d4-0000-4000-8000-000000000011';
const workId = 'a1b2c3d4-0000-4000-8000-000000000012';

describe('changes of one task’s category and tags from two devices', () => {
  it('keeps the tag Garden from the laptop and the tag Watering from the phone', () => {
    const task = toTask('Water plants', [toStep(stepId, 'Water plants')]);

    const laptop = save(task, { tagChanges: { addedIds: [gardenId], removedIds: [] } });
    const both = save(laptop, { tagChanges: { addedIds: [wateringId], removedIds: [] } });

    expect(toTaskLabels(both).tagIds).toEqual([gardenId, wateringId]);
  });

  it('keeps the category that arrives last', () => {
    const task = toTask('Water plants', [toStep(stepId, 'Water plants')]);

    const first = save(task, { categoryId: homeId });
    const last = save(first, { categoryId: workId });

    expect(toTaskLabels(last).categoryId).toBe(workId);
  });
});

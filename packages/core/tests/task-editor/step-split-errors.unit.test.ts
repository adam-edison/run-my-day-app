import { describe, expect, it } from 'vitest';

import { toStepSplitErrors } from '../../src/task-editor/step-split.helpers';
import { cleaner } from '../_fixtures/task-editor/cleaner-step';
import { toKeyMaker, toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('the errors of a split', () => {
  it('names the new step that has no name', () => {
    const errors = toStepSplitErrors(toTaskDraft([cleaner]), {
      key: 'cleaner',
      parts: [
        { title: 'Load', estimateSeconds: 480 },
        { title: '  ', estimateSeconds: 420 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(errors).toEqual(['Step 2: Enter a title.']);
  });

  it('refuses new steps that make the task longer than 24 hours, and accepts exactly 24 hours', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
    const draft = toTaskDraft([{ ...cleaner, key: stepId }]);
    const split = { key: stepId, toKey: () => '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60' };

    const tooLong = toStepSplitErrors(draft, {
      ...split,
      parts: [
        { title: 'Load', estimateSeconds: 86_400 },
        { title: 'Run', estimateSeconds: 1 },
      ],
    });
    const fitting = toStepSplitErrors(draft, {
      ...split,
      parts: [
        { title: 'Load', estimateSeconds: 86_399 },
        { title: 'Run', estimateSeconds: 1 },
      ],
    });

    expect(tooLong).toEqual(['A task can be at most 24 hours.']);
    expect(fitting).toEqual([]);
  });

  it('ignores another step without a name', () => {
    const draft = toTaskDraft([{ ...cleaner, key: 'unnamed', title: '' }, cleaner]);

    const errors = toStepSplitErrors(draft, {
      key: 'cleaner',
      parts: [
        { title: 'Load', estimateSeconds: 480 },
        { title: 'Run', estimateSeconds: 420 },
      ],
      toKey: toKeyMaker('new'),
    });

    expect(errors).toEqual([]);
  });
});

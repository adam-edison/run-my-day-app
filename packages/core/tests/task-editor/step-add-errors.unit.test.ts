import { describe, expect, it } from 'vitest';

import { toStepAddErrors } from '../../src/task-editor/task-changes.helpers';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

const driveId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const sleepId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

describe('the reasons to refuse a new step', () => {
  it('are none for a task of exactly 24 hours', () => {
    const drive = { ...toGroupedStep(driveId, null), estimateSeconds: 82_800 };
    const sleep = { ...toGroupedStep(sleepId, null), estimateSeconds: 3600 };

    expect(toStepAddErrors(toTaskDraft([drive, sleep]))).toEqual([]);
  });

  it('say that a task can be at most 24 hours when the new step makes it longer', () => {
    const drive = { ...toGroupedStep(driveId, null), estimateSeconds: 82_800 };
    const sleep = { ...toGroupedStep(sleepId, null), estimateSeconds: 3601 };

    expect(toStepAddErrors(toTaskDraft([drive, sleep]))).toEqual([
      'A task can be at most 24 hours.',
    ]);
  });
});

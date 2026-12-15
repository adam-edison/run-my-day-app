import { describe, expect, it } from 'vitest';

import { toStepRefusals } from '../../src/task-editor/step-refusal.helpers';
import { toPublicIssues } from '../_fixtures/task-editor/public-issues';
import { markStepDoneRequestSchema, updateTaskRequestSchema } from '../../src/task/task.domain';

const id = '0b4d5f0e-6c1a-4a8b-9f2e-3d4c5b6a7980';
const stepId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';

describe('step refusals from the server', () => {
  it('reads a repeated step ID as a repeated step', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [
        { id: stepId, title: 'Dishes', estimateSeconds: 600 },
        { id: stepId, title: 'Counters', estimateSeconds: 300 },
      ],
    });

    expect(toStepRefusals(toPublicIssues(parsed.error?.issues))).toEqual(['repeatedStep']);
  });

  it('reads an estimate of 24 h 0 m 1 s as a step that is too long', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: 'Write the report',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Write the report', estimateSeconds: 86_401 }],
    });

    expect(toStepRefusals(toPublicIssues(parsed.error?.issues))).toEqual(['stepTooLong']);
  });

  it('reads a time spent of 2,147,483,648 seconds as a time spent that is too long', () => {
    const parsed = markStepDoneRequestSchema.safeParse({
      id,
      stepId,
      timeSpentSeconds: 2_147_483_648,
    });

    expect(toStepRefusals(toPublicIssues(parsed.error?.issues))).toEqual(['timeSpentTooLong']);
  });

  it('reads an empty title, missing issues, and other data as no step refusal', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: '',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Dishes', estimateSeconds: 600 }],
    });

    expect([
      toStepRefusals(toPublicIssues(parsed.error?.issues)),
      toStepRefusals(undefined),
      toStepRefusals({ issues: [] }),
    ]).toEqual([[], [], []]);
  });
});

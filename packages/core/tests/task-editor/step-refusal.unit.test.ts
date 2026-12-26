import { toPublicSchemaIssue } from '@orpc/contract';
import { describe, expect, it } from 'vitest';

import { toStepRefusals } from '../../src/task-editor/step-refusal.helpers';
import {
  markStepDoneRequestSchema,
  updateTaskRequestSchema,
} from '../../src/task/task-request.domain';

const id = '0b4d5f0e-6c1a-4a8b-9f2e-3d4c5b6a7980';
const stepId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';

describe('step refusals from the server', () => {
  it('reads a repeated step ID as a repeated step', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: 'Clean kitchen',
      groups: [],
      due: null,
      repeat: null,
      steps: [
        { id: stepId, title: 'Dishes', estimateSeconds: 600, groupId: null },
        { id: stepId, title: 'Counters', estimateSeconds: 300, groupId: null },
      ],
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect(toStepRefusals({ issues })).toEqual(['repeatedStep']);
  });

  it('reads an estimate of 24 h 0 m 1 s as a step that is too long', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: 'Write the report',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Write the report', estimateSeconds: 86_401, groupId: null }],
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect(toStepRefusals({ issues })).toEqual(['stepTooLong']);
  });

  it('reads a time spent of 2,147,483,648 seconds as a time spent that is too long', () => {
    const parsed = markStepDoneRequestSchema.safeParse({
      id,
      stepId,
      timeSpentSeconds: 2_147_483_648,
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect(toStepRefusals({ issues })).toEqual(['timeSpentTooLong']);
  });

  it('reads no steps as a last step that was deleted', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [],
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect(toStepRefusals({ issues })).toEqual(['lastStepDeleted']);
  });

  it('reads a 0-second estimate and a 0-second time spent as no step refusal', () => {
    const zeroEstimate = updateTaskRequestSchema.safeParse({
      id,
      title: 'Clean kitchen',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Dishes', estimateSeconds: 0, groupId: null }],
    });
    const zeroTimeSpent = markStepDoneRequestSchema.safeParse({ id, stepId, timeSpentSeconds: 0 });
    const zeroEstimateIssues = zeroEstimate.error?.issues.map(toPublicSchemaIssue);
    const zeroTimeSpentIssues = zeroTimeSpent.error?.issues.map(toPublicSchemaIssue);

    expect([
      toStepRefusals({ issues: zeroEstimateIssues }),
      toStepRefusals({ issues: zeroTimeSpentIssues }),
    ]).toEqual([[], []]);
  });

  it('reads an empty title, missing data, and no issues as no step refusal', () => {
    const parsed = updateTaskRequestSchema.safeParse({
      id,
      title: '',
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Dishes', estimateSeconds: 600, groupId: null }],
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect([
      toStepRefusals({ issues }),
      toStepRefusals(undefined),
      toStepRefusals({ issues: [] }),
    ]).toEqual([[], [], []]);
  });
});

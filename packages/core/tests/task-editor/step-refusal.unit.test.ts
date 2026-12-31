import { toPublicSchemaIssue } from '@orpc/contract';
import { describe, expect, it } from 'vitest';

import { toStepRefusals } from '../../src/task-editor/step-refusal.helpers';
import {
  markStepDoneRequestSchema,
  updateTaskRequestSchema,
  wholeTaskRequestSchema,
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

  it('reads a third level of groups as groups that are nested too deep', () => {
    const [setId, repId, halfId] = [
      '1b2c3d4e-5f6a-4b7c-8d9e-1f2a3b4c5d6e',
      '2c3d4e5f-6a7b-4c8d-9e0f-3a4b5c6d7e8f',
      '3d4e5f6a-7b8c-4d9e-8f1a-4b5c6d7e8f9a',
    ];
    const parsed = wholeTaskRequestSchema.safeParse({
      id,
      title: 'Push-up workout',
      groups: [
        { id: setId, name: 'Set', loopCount: 3 },
        { id: repId, name: 'Rep', loopCount: 10, parentGroupId: setId },
        { id: halfId, name: 'Half', loopCount: 2, parentGroupId: repId },
      ],
      due: null,
      repeat: null,
      steps: [{ id: stepId, title: 'Down', estimateSeconds: 2, groupId: halfId }],
    });
    const issues = parsed.error?.issues.map(toPublicSchemaIssue);

    expect(toStepRefusals({ issues })).toContain('groupNestedTooDeep');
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

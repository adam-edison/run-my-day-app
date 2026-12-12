import { describe, expect, it } from 'vitest';

import { markStepDoneRequestSchema, updateTaskRequestSchema } from '../../src/task/task.domain';

describe('step limits', () => {
  it('accepts a step estimate of 2147483647 seconds in an update request', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [{ title: 'Dial', estimateSeconds: 2147483647 }],
      due: null,
      repeat: null,
    };

    expect(updateTaskRequestSchema.parse(request)).toEqual(request);
  });

  it('refuses a step estimate of 2147483648 seconds in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [{ title: 'Dial', estimateSeconds: 2147483648 }],
      due: null,
      repeat: null,
    });

    expect(result.success).toBe(false);
  });

  it('accepts a time spent of 2147483647 seconds in a mark step done request', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 2147483647,
    };

    expect(markStepDoneRequestSchema.parse(request)).toEqual(request);
  });

  it('refuses a time spent of 2147483648 seconds in a mark step done request', () => {
    const result = markStepDoneRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      timeSpentSeconds: 2147483648,
    });

    expect(result.success).toBe(false);
  });
});

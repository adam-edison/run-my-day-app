import { describe, expect, it } from 'vitest';

import { taskPrioritySchema, updateTaskRequestSchema } from '../../src/task/task.domain';

describe('task priority definition', () => {
  it('has the fixed priorities no priority, low, medium, high, and urgent', () => {
    expect(taskPrioritySchema.options).toEqual(['none', 'low', 'medium', 'high', 'urgent']);
  });

  it('accepts an update request that sets the priority to urgent', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      priority: 'urgent',
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
      due: null,
      repeat: null,
    });

    expect(result.data?.priority).toBe('urgent');
  });

  it('refuses an update request with a priority outside the fixed set', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      priority: 'critical',
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
      due: null,
      repeat: null,
    });

    expect(result.success).toBe(false);
  });
});

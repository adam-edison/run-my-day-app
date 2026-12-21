import { describe, expect, it } from 'vitest';

import { updateTaskRequestSchema } from '../../src/task/task-request.domain';
import { taskPriorityLabels, taskPrioritySchema } from '../../src/task/task-priority.domain';

describe('task priority definition', () => {
  it('lists no priority, low, medium, high, and urgent, in that order, with their P labels', () => {
    const labels = taskPrioritySchema.options.map(priority => taskPriorityLabels[priority]);

    expect(labels).toEqual(['No priority', 'P4 Low', 'P3 Medium', 'P2 High', 'P1 Urgent']);
  });

  it('refuses a save with a priority outside the fixed set', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the bank',
      priority: 'critical',
      groups: [],
      steps: [{ title: 'Call the bank', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    };

    expect(updateTaskRequestSchema.safeParse(request).success).toBe(false);
  });
});

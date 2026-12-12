import { describe, expect, it } from 'vitest';

import { taskSchema, updateTaskRequestSchema } from '../../src/task/task.domain';

describe('task notes definition', () => {
  it('refuses notes containing a null character in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      notes: 'Buy a\0washer',
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
      due: null,
      repeat: null,
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      "The notes contain a hidden character that can't be saved. Retype the pasted text.",
    ]);
  });

  it('keeps Markdown notes in an update request as typed', () => {
    const notes = '## Parts\n\n- Washer\n- **Wrench**';
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      notes,
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
      due: null,
      repeat: null,
    });

    expect(result.data?.notes).toBe('## Parts\n\n- Washer\n- **Wrench**');
  });

  it('refuses a task without notes', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none',
      status: 'ready',
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          status: 'ready',
          timeSpentSeconds: null,
        },
      ],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });
});

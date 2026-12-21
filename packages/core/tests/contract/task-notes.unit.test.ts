import { describe, expect, it } from 'vitest';

import { updateTaskRequestSchema } from '../../src/task/task-request.domain';
import { isLockedTaskEdited } from '../../src/task/task-lock.helpers';

describe('task notes definition', () => {
  it('refuses notes with a null character in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      notes: 'Buy a\0washer',
      groups: [],
      steps: [{ title: 'Fix sink', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'Remove the unsupported character from the notes.',
    ]);
  });

  it('keeps Markdown notes in an update request as typed, with their blank lines and spaces', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      notes: '## Parts\n\n- Washer  \n- **Wrench**\n',
      groups: [],
      steps: [{ title: 'Fix sink', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    });

    expect(result.data?.notes).toBe('## Parts\n\n- Washer  \n- **Wrench**\n');
  });

  it('refuses a notes edit on a Done task', () => {
    const fixSink = {
      id: '1d2c3b4a-5f6e-4a7b-8c9d-0e1f2a3b4c5d',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Fix sink',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '- Washer',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 300,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
    };
    const edit = {
      title: 'Fix sink',
      priority: 'none' as const,
      notes: '- Washer\n- Wrench',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
        },
      ],
      due: null,
      repeat: null,
    };

    expect(isLockedTaskEdited(fixSink, edit)).toBe(true);
  });
});

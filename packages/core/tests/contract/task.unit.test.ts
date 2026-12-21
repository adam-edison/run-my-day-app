import { describe, expect, it } from 'vitest';

import { taskSchema, taskTitleSchema } from '../../src/task/task.domain';
import { taskIdRequestSchema, updateTaskRequestSchema } from '../../src/task/task-request.domain';
import { createTaskRequestSchema } from '../../src/task/task-create.domain';

describe('task definition', () => {
  it('trims spaces around a task title', () => {
    expect(taskTitleSchema.parse('  Call the dentist  ')).toBe('Call the dentist');
  });

  it('refuses an empty title with a field message', () => {
    const result = taskTitleSchema.safeParse('');

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a title.']);
  });

  it('refuses a title made of spaces with a field message', () => {
    const result = taskTitleSchema.safeParse('   ');

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a title.']);
  });

  it('refuses a title containing a null character', () => {
    const result = taskTitleSchema.safeParse('Call\0the dentist');

    expect(result.success).toBe(false);
  });

  it('refuses an ID in a create request', () => {
    const result = createTaskRequestSchema.safeParse({
      title: 'Call the dentist',
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
    });

    expect(result.success).toBe(false);
  });

  it('trims ECMAScript whitespace around a renamed task title', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    const steps = [{ title: 'Dial', estimateSeconds: 300, groupId: null }];

    expect(
      updateTaskRequestSchema.parse({
        id,
        title: '\u00A0Call the dentist\u2028',
        steps,
        due: null,
        repeat: null,
      })
    ).toEqual({
      id,
      title: 'Call the dentist',
      steps,
      groups: [],
      due: null,
      repeat: null,
      editEventId: null,
    });
  });

  it('refuses a blank title in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: '\u00A0\u2028',
      groups: [],
      steps: [{ title: 'Dial', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a title.']);
  });

  it('requires a UUID for a task ID request', () => {
    expect(taskIdRequestSchema.safeParse({ id: 'missing' }).success).toBe(false);
  });

  it('accepts a task with a UUID, title, UTC creation time, and one step', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      lastCompletedAt: null,
      completionCount: 0,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    expect(taskSchema.parse(task)).toEqual(task);
  });

  it('rejects a response with a title that has surrounding whitespace', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist\u00A0',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('refuses a task with an invalid creation time', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      createdAt: 'December',
      status: 'ready' as const,
      due: null,
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('refuses an update request with no steps', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [],
      due: null,
      repeat: null,
    });

    expect(result.success).toBe(false);
  });

  it('refuses a blank step title in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [{ title: ' ', estimateSeconds: 300, groupId: null }],
      due: null,
      repeat: null,
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a title.']);
  });

  it('accepts an update request with a due date and a due time', () => {
    const request = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Submit form',
      steps: [{ title: 'Submit form', estimateSeconds: 300, groupId: null }],
      groups: [],
      due: { date: '2026-12-18', time: '17:00', isOptional: false },
      repeat: null,
      editEventId: '9b1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    };

    expect(updateTaskRequestSchema.parse(request)).toEqual(request);
  });

  it('refuses a due time with seconds in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Submit form',
      steps: [{ title: 'Submit form', estimateSeconds: 300, groupId: null }],
      due: { date: '2026-12-18', time: '17:00:30', isOptional: false },
      repeat: null,
    });

    expect(result.success).toBe(false);
  });

  it('refuses a task with no steps', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      repeat: null,
      steps: [],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });
});

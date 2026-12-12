import { describe, expect, it } from 'vitest';

import {
  createTaskRequestSchema,
  taskIdRequestSchema,
  taskPrioritySchema,
  taskSchema,
  taskTitleSchema,
  updateTaskRequestSchema,
} from '../../src/task/task.domain';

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

    const steps = [{ title: 'Dial', estimateSeconds: 300 }];

    expect(
      updateTaskRequestSchema.parse({ id, title: '\u00A0Call the dentist\u2028', steps })
    ).toEqual({ id, title: 'Call the dentist', steps });
  });

  it('refuses a blank title in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: '\u00A0\u2028',
      steps: [{ title: 'Dial', estimateSeconds: 300 }],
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
      priority: 'none',
      status: 'ready',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };

    expect(taskSchema.parse(task)).toEqual(task);
  });

  it('rejects a response with a title that has surrounding whitespace', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist\u00A0',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none',
      status: 'ready',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('refuses a task with an invalid creation time', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      createdAt: 'December',
      priority: 'none',
      status: 'ready',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the dentist',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('refuses an update request with no steps', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [],
    });

    expect(result.success).toBe(false);
  });

  it('refuses a blank step title in an update request', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      steps: [{ title: ' ', estimateSeconds: 300 }],
    });

    expect(result.error?.issues.map(issue => issue.message)).toEqual(['Enter a title.']);
  });

  it('refuses a task with no steps', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Call the dentist',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none',
      status: 'ready',
      steps: [],
    };

    expect(taskSchema.safeParse(task).success).toBe(false);
  });

  it('accepts an update request that loops a step 3 times', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Workout',
      steps: [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 3 }],
    });

    expect(result.data?.steps).toEqual([
      { title: '10 push-ups', estimateSeconds: 120, loopCount: 3 },
    ]);
  });

  it('refuses an update request with a loop count of 0', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Workout',
      steps: [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 0 }],
    });

    expect(result.success).toBe(false);
  });

  it('refuses a loop count larger than the database integer column holds', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Workout',
      steps: [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 2147483648 }],
    });

    expect(result.success).toBe(false);
  });

  it('has the fixed priorities no priority, low, medium, high, and urgent', () => {
    expect(taskPrioritySchema.options).toEqual(['none', 'low', 'medium', 'high', 'urgent']);
  });

  it('accepts an update request that sets the priority to urgent', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      priority: 'urgent',
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
    });

    expect(result.data?.priority).toBe('urgent');
  });

  it('refuses an update request with a priority outside the fixed set', () => {
    const result = updateTaskRequestSchema.safeParse({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      title: 'Fix sink',
      priority: 'critical',
      steps: [{ title: 'Fix sink', estimateSeconds: 300 }],
    });

    expect(result.success).toBe(false);
  });
});

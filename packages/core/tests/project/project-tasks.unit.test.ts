import { describe, expect, it } from 'vitest';

import {
  isProjectHidden,
  isProjectTaskRunnable,
  toProjectEstimateSeconds,
} from '../../src/project/project-tasks.helpers';

const buyPaintId = '0f6c2b1e-6a4d-4c3e-9b7a-1d2e3f4a5b61';
const moveFurnitureId = '0f6c2b1e-6a4d-4c3e-9b7a-1d2e3f4a5b62';
const tapeEdgesId = '0f6c2b1e-6a4d-4c3e-9b7a-1d2e3f4a5b63';

describe('project order', () => {
  it('makes Move furniture wait until Buy paint is complete when Paint the bedroom runs in order', () => {
    const tasks = [
      { id: buyPaintId, status: 'ready' as const },
      { id: moveFurnitureId, status: 'ready' as const },
      { id: tapeEdgesId, status: 'ready' as const },
    ];

    expect(isProjectTaskRunnable({ order: 'inOrder', tasks }, buyPaintId)).toBe(true);
    expect(isProjectTaskRunnable({ order: 'inOrder', tasks }, moveFurnitureId)).toBe(false);
  });

  it('lets Move furniture run once Buy paint is Done', () => {
    const tasks = [
      { id: buyPaintId, status: 'done' as const },
      { id: moveFurnitureId, status: 'ready' as const },
      { id: tapeEdgesId, status: 'ready' as const },
    ];

    expect(isProjectTaskRunnable({ order: 'inOrder', tasks }, moveFurnitureId)).toBe(true);
    expect(isProjectTaskRunnable({ order: 'inOrder', tasks }, tapeEdgesId)).toBe(false);
  });

  it('lets Move furniture run first when Paint the bedroom runs in any order', () => {
    const tasks = [
      { id: buyPaintId, status: 'ready' as const },
      { id: moveFurnitureId, status: 'ready' as const },
      { id: tapeEdgesId, status: 'ready' as const },
    ];

    expect(isProjectTaskRunnable({ order: 'anyOrder', tasks }, moveFurnitureId)).toBe(true);
    expect(isProjectTaskRunnable({ order: 'anyOrder', tasks }, tapeEdgesId)).toBe(true);
  });

  it('does not let a Canceled earlier task hold back the next task in order', () => {
    const tasks = [
      { id: buyPaintId, status: 'canceled' as const },
      { id: moveFurnitureId, status: 'started' as const },
    ];

    expect(isProjectTaskRunnable({ order: 'inOrder', tasks }, moveFurnitureId)).toBe(true);
  });

  it('refuses to answer for a task that the project does not contain', () => {
    const tasks = [{ id: buyPaintId, status: 'ready' as const }];

    expect(() => isProjectTaskRunnable({ order: 'inOrder', tasks }, tapeEdgesId)).toThrow(
      'The project does not contain the task'
    );
  });
});

describe('project start date', () => {
  it('hides the tasks of a project that starts on December 20 until that day', () => {
    expect(isProjectHidden('2026-12-20', '2026-12-19')).toBe(true);
    expect(isProjectHidden('2026-12-20', '2026-12-20')).toBe(false);
    expect(isProjectHidden('2026-12-20', '2027-01-02')).toBe(false);
  });

  it('shows the tasks of a project without a start date', () => {
    expect(isProjectHidden(null, '2026-12-19')).toBe(false);
  });
});

describe('project estimate', () => {
  it('is the sum of the estimates of Buy paint, Move furniture, and Tape edges', () => {
    const tasks = [
      { steps: [{ estimateSeconds: 1800 }] },
      { steps: [{ estimateSeconds: 600 }, { estimateSeconds: 900 }] },
      { steps: [{ estimateSeconds: 1200 }] },
    ];

    expect(toProjectEstimateSeconds(tasks)).toBe(4500);
  });

  it('is zero for a project with no tasks', () => {
    expect(toProjectEstimateSeconds([])).toBe(0);
  });
});

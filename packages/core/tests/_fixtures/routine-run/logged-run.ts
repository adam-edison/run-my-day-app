import { vi } from 'vitest';

import type { Routine } from '../../../src/routine/routine';
import type { SavedRun } from '../../../src/routine-run/routine-run';
import { startRunOf, toMarkedDone, toRunLogApi } from './routine-run';
import { toTask } from '../routine-editor/ready-routine-editor';

type RunLogMock = ReturnType<typeof toRunLogApi>;

export function startLoggedRun(routine: Routine) {
  const runLogApi = toRunLogApi();
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const markStepDone = toMarkedDone(toTask('Shower', 60));
  return { actor: startRunOf(routine, { getRoutine, markStepDone, runLogApi }), runLogApi };
}

export function toRunLines({ recordRunStart, recordRunEnd }: RunLogMock): string[] {
  const starts = recordRunStart.mock.calls.map(([record], index) => ({
    order: recordRunStart.mock.invocationCallOrder[index] ?? 0,
    line: `${toClock(record.startedAt)} ${record.routineName} started`,
  }));
  const ends = recordRunEnd.mock.calls.map(([record], index) => ({
    order: recordRunEnd.mock.invocationCallOrder[index] ?? 0,
    line: `${toClock(record.endedAt)} ${record.routineName} ${record.outcome}`,
  }));
  const calls = [...starts, ...ends].sort((one, other) => one.order - other.order);
  return calls.map(({ line }) => line);
}

export function toSavedByOlderApp(run: SavedRun): SavedRun {
  const { innerRuns: _innerRuns, innerRunRecords: _innerRunRecords, ...older } = run;
  const steps = run.steps.map(step => ({
    ...step,
    routines: step.routines.map(({ key, name }) => ({ key, name })),
  }));
  return { ...older, steps };
}

function toClock(moment: string): string {
  return moment.slice(11, 16);
}

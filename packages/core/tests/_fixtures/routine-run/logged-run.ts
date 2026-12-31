import { vi } from 'vitest';

import type { Routine } from '../../../src/routine/routine';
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
    line: `${toClock(record.startedAt)} ${toRecordedName(record)} started`,
  }));
  const ends = recordRunEnd.mock.calls.map(([record], index) => ({
    order: recordRunEnd.mock.invocationCallOrder[index] ?? 0,
    line: `${toClock(record.endedAt)} ${toRecordedName(record)} ${record.outcome}`,
  }));
  const calls = [...starts, ...ends].sort((one, other) => one.order - other.order);
  return calls.map(({ line }) => line);
}

export function toRecordedName(record: object): string {
  return 'routineName' in record ? String(record.routineName) : '';
}

function toClock(moment: string): string {
  return moment.slice(11, 16);
}

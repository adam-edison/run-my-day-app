import { toRecordedItems } from './inner-run.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import type { LoggedRunEnd, LoggedRunStart, RunFields } from './run-record.domain';

export function toRunStartRecord(context: RoutineRunContext): LoggedRunStart {
  const { runId, source, name, block, runStartedAt: startedAt } = context;

  if (source.type === 'block') {
    const isRestart = block?.isRestart === true;
    return { runId, blockId: source.id, blockName: name, startedAt, isRestart };
  }

  return { ...toRunFields(context, source), startedAt };
}

export function toRunEndRecord(context: RoutineRunContext): LoggedRunEnd {
  const { runId, source, name, steps, currentIndex, awayTaskIds, stoppedTaskIds } = context;
  const changes = {
    endedAt: new Date(context.currentStartedAt).toISOString(),
    ...toRecordedItems(context, undefined),
  };

  if (source.type === 'block') {
    return { runId, blockId: source.id, blockName: name, ...changes };
  }

  const openTaskIds = [...awayTaskIds, ...stoppedTaskIds];
  const isComplete = currentIndex >= steps.length && openTaskIds.length === 0;
  const outcome = isComplete ? 'complete' : 'incomplete';
  return { ...toRunFields(context, source), ...changes, outcome };
}

function toRunFields(
  { runId, name }: RoutineRunContext,
  source: Exclude<RoutineRunContext['source'], { type: 'block' }>
): RunFields {
  if (source.type === 'routine') {
    return { runId, routineId: source.id, routineName: name };
  }

  return source.type === 'task'
    ? { runId, taskId: source.id }
    : { runId, taskId: source.taskId, stepId: source.id };
}

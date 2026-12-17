import type { RunEvent } from '../activity-log/run-event.domain';
import type { RunEndRecord, RunStartRecord, StepRunRecord } from './run-record.domain';

export function toRunStartedEvent({
  runId,
  routineId,
  routineName,
  startedAt,
}: RunStartRecord): RunEvent {
  return {
    occurredAt: startedAt,
    itemType: 'routine',
    itemId: routineId,
    eventType: 'runStarted',
    changes: { runId, routineName },
  };
}

export function toRunEndedEvents(record: RunEndRecord): RunEvent[] {
  const { runId, routineId, routineName, endedAt } = record;
  const stepRunEvents = record.stepRuns.map(stepRun => toStepRunEvent(record, stepRun));
  const endedEvent: RunEvent = {
    occurredAt: endedAt,
    itemType: 'routine',
    itemId: routineId,
    eventType: 'runEnded',
    changes: { runId, routineName, outcome: 'complete' },
  };
  return [...stepRunEvents, endedEvent];
}

function toStepRunEvent(
  { runId, routineId, routineName }: RunEndRecord,
  { taskId, stepId, startedAt, estimateSeconds, realSeconds }: StepRunRecord
): RunEvent {
  return {
    occurredAt: startedAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: {
      runId,
      routineId,
      routineName,
      taskId,
      estimateSeconds,
      realSeconds,
      outcome: 'done',
    },
  };
}

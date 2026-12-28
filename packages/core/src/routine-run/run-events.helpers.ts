import type { RunEvent } from '../activity-log/run-event.domain';
import type {
  PauseChange,
  RunEndRecord,
  RunStartRecord,
  StepExtension,
  StepRunRecord,
} from './run-record.domain';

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
  const { runId, routineId, routineName, endedAt, outcome, doneStepCount } = record;
  const pauseEvents = record.pauseChanges.map(change => toPauseEvent(record, change));
  const extendedEvents = record.extensions.map(extension => toExtendedEvent(record, extension));
  const stepRunEvents = record.stepRuns.map(stepRun => toStepRunEvent(record, stepRun));
  const endedEvent: RunEvent = {
    occurredAt: endedAt,
    itemType: 'routine',
    itemId: routineId,
    eventType: 'runEnded',
    changes: { runId, routineName, outcome, doneStepCount },
  };
  return [...pauseEvents, ...extendedEvents, ...stepRunEvents, endedEvent];
}

function toPauseEvent(
  { runId, routineId, routineName }: RunEndRecord,
  change: PauseChange
): RunEvent {
  const { taskId, stepId, occurredAt } = change;
  const fields = { occurredAt, itemType: 'step', itemId: stepId } as const;
  const changes = { runId, routineId, routineName, taskId };
  return change.type === 'paused'
    ? {
        ...fields,
        eventType: 'paused',
        changes: { ...changes, lengthSeconds: change.lengthSeconds },
      }
    : { ...fields, eventType: 'resumed', changes };
}

function toExtendedEvent(
  { runId, routineId, routineName }: RunEndRecord,
  { taskId, stepId, occurredAt, addedSeconds }: StepExtension
): RunEvent {
  return {
    occurredAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'extended',
    changes: { runId, routineId, routineName, taskId, addedSeconds },
  };
}

function toStepRunEvent(
  { runId, routineId, routineName }: RunEndRecord,
  { taskId, stepId, startedAt, estimateSeconds, realSeconds, outcome }: StepRunRecord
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
      outcome,
    },
  };
}

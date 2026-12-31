import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
import type {
  PauseChange,
  RunEndRecord,
  RunFields,
  RunStartRecord,
  StepExtension,
  StepRunRecord,
} from './run-record.domain';

export function toRunStartedEvent(record: RunStartRecord): RunEvent {
  const { runId, startedAt } = record;
  const fields = { occurredAt: startedAt, eventType: 'runStarted' } as const;

  if ('routineId' in record) {
    const { routineId, routineName, outerRunId } = record;
    const changes = { runId, outerRunId, routineName };
    return { ...fields, itemType: 'routine', itemId: routineId, changes };
  }

  const { taskId } = record;
  return 'stepId' in record
    ? { ...fields, itemType: 'step', itemId: record.stepId, changes: { runId, taskId } }
    : { ...fields, itemType: 'task', itemId: taskId, changes: { runId } };
}

export function toRunEndedEvents(record: RunEndRecord): RunEvent[] {
  const pauseEvents = record.pauseChanges.map(change => toPauseEvent(record, change));
  const extendedEvents = record.extensions.map(extension => toExtendedEvent(record, extension));
  const stepRunEvents = record.stepRuns.map(stepRun => toStepRunEvent(record, stepRun));
  return [...pauseEvents, ...extendedEvents, ...stepRunEvents, ...toRunEndEvents(record)];
}

export function toStepRunEvent(
  record: RunFields,
  { taskId, stepId, startedAt, ...details }: StepRunRecord
): StepRunEvent {
  return {
    occurredAt: startedAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: { ...toStepChanges(record, taskId), ...details },
  };
}

function toRunEndEvents(record: RunEndRecord): RunEvent[] {
  const { runId, endedAt, outcome, doneStepCount } = record;
  const fields = { occurredAt: endedAt, eventType: 'runEnded' } as const;
  const changes = { runId, outcome, doneStepCount };

  if ('routineId' in record) {
    const { routineId, routineName, outerRunId } = record;
    const routineChanges = { ...changes, outerRunId, routineName };
    return [{ ...fields, itemType: 'routine', itemId: routineId, changes: routineChanges }];
  }

  return 'stepId' in record
    ? []
    : [{ ...fields, itemType: 'task', itemId: record.taskId, changes }];
}

function toStepChanges(record: RunFields, taskId: string) {
  const { runId } = record;
  return 'routineId' in record
    ? { runId, routineId: record.routineId, routineName: record.routineName, taskId }
    : { runId, taskId };
}

function toPauseEvent(record: RunEndRecord, change: PauseChange): RunEvent {
  const { taskId, stepId, occurredAt } = change;
  const fields = { occurredAt, itemType: 'step', itemId: stepId } as const;
  const changes = toStepChanges(record, taskId);
  return change.type === 'paused'
    ? {
        ...fields,
        eventType: 'paused',
        changes: { ...changes, lengthSeconds: change.lengthSeconds },
      }
    : { ...fields, eventType: 'resumed', changes };
}

function toExtendedEvent(
  record: RunEndRecord,
  { taskId, stepId, occurredAt, addedSeconds }: StepExtension
): RunEvent {
  return {
    occurredAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'extended',
    changes: { ...toStepChanges(record, taskId), addedSeconds },
  };
}

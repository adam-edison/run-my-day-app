import type { RunEvent } from '../activity-log/run-event.domain';
import type {
  PauseChange,
  LoggedRunEnd,
  LoggedRunStart,
  StepExtension,
  StepRunOwner,
  StepRunRecord,
} from './run-record.domain';

export function toRunStartedEvent(record: LoggedRunStart): RunEvent {
  const { runId, startedAt } = record;

  if ('blockId' in record) {
    return {
      occurredAt: startedAt,
      itemType: 'block',
      itemId: record.blockId,
      eventType: record.isRestart ? 'runRestarted' : 'runStarted',
      changes: { runId, blockName: record.blockName },
    };
  }

  return {
    occurredAt: startedAt,
    itemType: 'routine',
    itemId: record.routineId,
    eventType: 'runStarted',
    changes: { runId, routineName: record.routineName },
  };
}

export function toRunEndedEvents(record: LoggedRunEnd): RunEvent[] {
  const owner = toStepRunOwner(record);
  const pauseEvents = record.pauseChanges.map(change => toPauseEvent(owner, change));
  const extendedEvents = record.extensions.map(extension => toExtendedEvent(owner, extension));
  const stepRunEvents = record.stepRuns.map(stepRun => toStepRunEvent(owner, stepRun));
  const endedEvent = toRunEndedEvent(record);
  return [...pauseEvents, ...extendedEvents, ...stepRunEvents, endedEvent];
}

function toRunEndedEvent(record: LoggedRunEnd): RunEvent {
  const { runId, endedAt } = record;

  if ('blockId' in record) {
    return {
      occurredAt: endedAt,
      itemType: 'block',
      itemId: record.blockId,
      eventType: 'runEnded',
      changes: { runId, blockName: record.blockName },
    };
  }

  return {
    occurredAt: endedAt,
    itemType: 'routine',
    itemId: record.routineId,
    eventType: 'runEnded',
    changes: { runId, routineName: record.routineName, outcome: record.outcome },
  };
}

function toStepRunOwner(record: LoggedRunEnd): StepRunOwner {
  if ('blockId' in record) {
    const { runId, blockId, blockName } = record;
    return { runId, blockId, blockName };
  }

  const { runId, routineId, routineName, block } = record;
  const routine = { runId, routineId, routineName };
  return block === undefined ? routine : { ...routine, blockId: block.id, blockName: block.name };
}

function toPauseEvent(owner: StepRunOwner, change: PauseChange): RunEvent {
  const { taskId, stepId, occurredAt } = change;
  const fields = { occurredAt, itemType: 'step', itemId: stepId } as const;
  const changes = { ...owner, taskId };
  return change.type === 'paused'
    ? {
        ...fields,
        eventType: 'paused',
        changes: { ...changes, lengthSeconds: change.lengthSeconds },
      }
    : { ...fields, eventType: 'resumed', changes };
}

function toExtendedEvent(
  owner: StepRunOwner,
  { taskId, stepId, occurredAt, addedSeconds }: StepExtension
): RunEvent {
  return {
    occurredAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'extended',
    changes: { ...owner, taskId, addedSeconds },
  };
}

function toStepRunEvent(
  owner: StepRunOwner,
  { taskId, stepId, startedAt, estimateSeconds, realSeconds, outcome }: StepRunRecord
): RunEvent {
  return {
    occurredAt: startedAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: { ...owner, taskId, estimateSeconds, realSeconds, outcome },
  };
}

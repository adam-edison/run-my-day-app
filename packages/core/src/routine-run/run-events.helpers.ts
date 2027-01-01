import type { RunEvent, StepRunEvent } from '../activity-log/run-event.domain';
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
  const fields = { occurredAt: startedAt, eventType: 'runStarted' } as const;

  if ('blockId' in record) {
    const { blockId, blockName, isRestart } = record;
    const eventType = isRestart ? 'runRestarted' : 'runStarted';
    const changes = { runId, blockName };
    return { ...fields, eventType, itemType: 'block', itemId: blockId, changes };
  }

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

export function toRunEndedEvents(record: LoggedRunEnd): RunEvent[] {
  const owner = toStepRunOwner(record);
  const pauseEvents = record.pauseChanges.map(change => toPauseEvent(owner, change));
  const extendedEvents = record.extensions.map(extension => toExtendedEvent(owner, extension));
  const outer = 'outerRunId' in record ? { outerRunId: record.outerRunId } : {};
  const stepRunOwner = { ...owner, ...outer };
  const stepRunEvents = record.stepRuns.map(stepRun => toStepRunEvent(stepRunOwner, stepRun));
  return [...pauseEvents, ...extendedEvents, ...stepRunEvents, ...toRunEndEvents(record)];
}

export function toStepRunEvent(
  owner: StepRunOwner,
  { taskId, stepId, startedAt, ...details }: StepRunRecord
): StepRunEvent {
  return {
    occurredAt: startedAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: { ...owner, taskId, ...details },
  };
}

function toRunEndEvents(record: LoggedRunEnd): RunEvent[] {
  const { runId, endedAt } = record;
  const fields = { occurredAt: endedAt, eventType: 'runEnded' } as const;

  if ('blockId' in record) {
    const { blockId, blockName } = record;
    return [{ ...fields, itemType: 'block', itemId: blockId, changes: { runId, blockName } }];
  }

  const { outcome, doneStepCount } = record;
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

function toStepRunOwner(record: LoggedRunEnd): StepRunOwner {
  const { runId } = record;

  if ('blockId' in record) {
    return { runId, blockId: record.blockId, blockName: record.blockName };
  }

  if ('routineId' in record) {
    const { routineId, routineName, block } = record;
    const routine = { runId, routineId, routineName };
    return block === undefined ? routine : { ...routine, blockId: block.id, blockName: block.name };
  }

  return { runId };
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

import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type {
  HistoryCompletion,
  HistoryRunEvent,
  HistoryRunRecord,
  HistoryStepRunEvent,
  HistoryTaskEvent,
} from './history-screen.domain';

export function isRunEvent(event: ActivityEvent): event is HistoryRunEvent {
  return 'runId' in event.changes;
}

export function withGoingStepRuns(
  events: ActivityEvent[],
  goingStepRuns: HistoryStepRunEvent[]
): ActivityEvent[] {
  const runEvents = events.filter(isRunEvent);
  const startedRunIds = runEvents.map(({ changes }) => changes.runId);
  const loggedRunIds = runEvents.filter(isLoggedAtEnd).map(({ changes }) => changes.runId);
  const started = new Set(startedRunIds);
  const logged = new Set(loggedRunIds);
  const added = goingStepRuns.filter(
    ({ changes: { runId } }) => started.has(runId) && !logged.has(runId)
  );
  return [...events, ...added].sort((one, other) => toTime(one) - toTime(other));
}

export function toRunRecords(
  events: ActivityEvent[],
  goingStepRuns: HistoryStepRunEvent[]
): Map<string, HistoryRunRecord> {
  const ids = goingStepRuns.map(({ id }) => id);
  const goingIds = new Set(ids);
  const eventsOfRuns = toEventsOfRuns(events);
  const changesOfRuns = new Map<string, HistoryTaskEvent[]>();

  for (const event of events) {
    if (event.itemType === 'task' && 'runId' in event && event.runId !== undefined) {
      addToRun(changesOfRuns, event.runId, event);
    }
  }

  const records = new Map<string, HistoryRunRecord>();

  for (const [runId, runEvents] of eventsOfRuns) {
    const [first] = toEventsFromStart(runEvents);

    if (first !== undefined) {
      const taskChanges = changesOfRuns.get(runId) ?? [];
      const logged = runEvents.filter(({ id }) => !goingIds.has(id));
      const stepRuns = toPlayedOrder(runEvents);
      const state = toRunState(first, logged);
      const endedAt = findRunEnd(logged)?.occurredAt ?? null;
      records.set(runId, { first, state, endedAt, stepRuns, taskChanges });
    }
  }

  return records;
}

export function toCompletions({
  stepRuns,
  taskChanges,
}: HistoryRunRecord): Map<string, HistoryCompletion> {
  const runsByEntry = stepRuns.map(stepRun => [stepRun.changes.place.entryKey, stepRun] as const);
  const lastRuns = new Map(runsByEntry);
  const skippedRuns = stepRuns.filter(({ changes }) => changes.outcome === 'skipped');
  const skippedKeys = skippedRuns.map(({ changes }) => changes.place.entryKey);
  const skippedEntries = new Set(skippedKeys);
  const doneRuns = [...lastRuns.values()]
    .filter(({ changes }) => changes.outcome === 'done')
    .reverse()
    .sort((one, other) => toSkipRank(one, skippedEntries) - toSkipRank(other, skippedEntries));
  const completions = new Map<string, HistoryCompletion>();

  for (const change of [...taskChanges].reverse()) {
    const [completion] = listCompletions(taskChanges, change);
    const lastRun = doneRuns.find(
      ({ id, changes }) => changes.taskId === change.itemId && !completions.has(id)
    );

    if (completion !== undefined && lastRun !== undefined) {
      completions.set(lastRun.id, completion);
    }
  }

  return completions;
}

function toEventsOfRuns(events: ActivityEvent[]): Map<string, HistoryRunEvent[]> {
  const outerRunIds = toOuterRunIds(events);
  const eventsOfRuns = new Map<string, HistoryRunEvent[]>();

  for (const event of events.filter(isRunEvent)) {
    const { runId } = event.changes;
    const outerRunId = outerRunIds.get(runId);

    if (outerRunId === undefined || event.eventType === 'run') {
      addToRun(eventsOfRuns, outerRunId ?? runId, event);
    }
  }

  return eventsOfRuns;
}

function toEventsFromStart(runEvents: HistoryRunEvent[]): HistoryRunEvent[] {
  const starts = runEvents.filter(
    ({ eventType }) => eventType === 'runStarted' || eventType === 'runRestarted'
  );
  return [...starts, ...runEvents];
}

function toSkipRank({ changes }: HistoryStepRunEvent, skippedEntries: Set<string>): number {
  return skippedEntries.has(changes.place.entryKey) ? 1 : 0;
}

function listCompletions(
  taskChanges: HistoryTaskEvent[],
  change: HistoryTaskEvent
): HistoryCompletion[] {
  if (change.eventType === 'extraCompletion') {
    return [{ status: 'extraCompletion', due: change.changes.due }];
  }

  if (change.eventType !== 'statusChanged' || change.changes.status.new !== 'done') {
    return [];
  }

  const due = findNewDue(taskChanges, change);
  return [{ status: change.changes.status.new, due }];
}

function findNewDue(
  taskChanges: HistoryTaskEvent[],
  { itemId, occurredAt }: HistoryTaskEvent
): HistoryCompletion['due'] {
  const moves = taskChanges.flatMap(change =>
    change.eventType === 'edited' && change.itemId === itemId && change.occurredAt === occurredAt
      ? [change.changes.due]
      : []
  );
  return moves.find(due => due !== undefined)?.new;
}

function findRunEnd(logged: HistoryRunEvent[]) {
  return logged.find(event => event.eventType === 'runEnded');
}

function toRunState(first: HistoryRunEvent, logged: HistoryRunEvent[]): HistoryRunRecord['state'] {
  const end = findRunEnd(logged);

  if (end?.itemType === 'block') {
    return 'ended';
  }

  if (end !== undefined) {
    return end.changes.outcome === 'complete' ? 'complete' : 'stopped';
  }

  const stepRuns = logged.filter(event => event.eventType === 'run');

  if (first.itemType !== 'step' || stepRuns.length === 0) {
    return 'inProgress';
  }

  const isStopped = stepRuns.some(({ changes }) => changes.outcome === 'interrupted');
  return isStopped ? 'stopped' : 'complete';
}

function toPlayedOrder(events: HistoryRunEvent[]): HistoryStepRunEvent[] {
  const stepRuns = events.filter(event => event.eventType === 'run');
  return stepRuns.sort((one, other) => one.changes.place.position - other.changes.place.position);
}

function isLoggedAtEnd(event: HistoryRunEvent): boolean {
  return event.eventType === 'run' || event.eventType === 'runEnded';
}

function toOuterRunIds(events: ActivityEvent[]): Map<string, string> {
  const outerRunIds = new Map<string, string>();

  for (const { changes } of events) {
    if ('outerRunId' in changes && changes.outerRunId !== undefined) {
      outerRunIds.set(changes.runId, changes.outerRunId);
    }
  }

  return outerRunIds;
}

function addToRun<Item>(itemsOfRuns: Map<string, Item[]>, runId: string, item: Item): void {
  const items = itemsOfRuns.get(runId);

  if (items === undefined) {
    itemsOfRuns.set(runId, [item]);
  } else {
    items.push(item);
  }
}

function toTime({ occurredAt }: ActivityEvent): number {
  return Date.parse(occurredAt);
}

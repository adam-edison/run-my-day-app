import type { ActivityEvent, NewActivityEvent } from '../../../src/activity-log/activity-log';
import { type HistoryKindFilter, toHistoryDays } from '../../../src/history-screen/history-screen';
import type { Task } from '../../../src/task/task';

const dayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed' as const,
    timeZone: 'UTC',
    firstDayOfWeek: 'monday' as const,
  },
];

interface RunHistoryInput {
  events: ActivityEvent[];
  tasks: Task[];
  kind: HistoryKindFilter;
  search: string;
}

export function toField(label: string, text: string) {
  return { label, type: 'value', value: { type: 'text', text } };
}

export function toRunHistoryDetails({ events, tasks, kind, search }: RunHistoryInput) {
  return toRunHistoryDays({ events, tasks, kind, search }).flatMap(day =>
    day.entries.map(({ details }) => [details.heading, details.fields])
  );
}

export function toRunHistoryRows({ events, tasks, kind, search }: RunHistoryInput) {
  const days = toRunHistoryDays({ events, tasks, kind, search });
  return days.flatMap(day =>
    day.entries.map(({ time, title, kind: rowKind, change }) => [time, title, rowKind, change])
  );
}

const routineId = '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d';

interface StepRunSetup {
  stepId: string;
  routineName: string;
  startedAt: string;
  estimateSeconds: number;
  realSeconds: number;
  outcome?: 'done' | 'interrupted';
}

export function toStepRunEvent(
  runId: string,
  { stepId, startedAt, outcome = 'done', ...stepRun }: StepRunSetup
): ActivityEvent {
  return {
    id: crypto.randomUUID(),
    occurredAt: startedAt,
    itemType: 'step',
    itemId: stepId,
    eventType: 'run',
    changes: {
      runId,
      routineId,
      taskId: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
      outcome,
      ...stepRun,
    },
  };
}

export function withEventIds(events: NewActivityEvent[]): ActivityEvent[] {
  return events.map(event => ({ ...event, id: crypto.randomUUID() }));
}

export function toRunStartedEvent(runId: string, routineName: string, at: string): ActivityEvent {
  return {
    id: crypto.randomUUID(),
    occurredAt: at,
    itemType: 'routine',
    itemId: routineId,
    eventType: 'runStarted',
    changes: { runId, routineName },
  };
}

export function toRunStoppedEvent(runId: string, routineName: string, at: string): ActivityEvent {
  return toRunEndEvent({ runId, routineName, outcome: 'incomplete' }, at);
}

export function toRunEndedEvent(runId: string, routineName: string, at: string): ActivityEvent {
  return toRunEndEvent({ runId, routineName, outcome: 'complete' }, at);
}

export function toInnerRunEndedEvent(
  run: { runId: string; routineName: string; doneStepCount: number },
  at: string
): ActivityEvent {
  return toRunEndEvent({ ...run, outcome: 'complete' }, at);
}

export function toTaskWithSteps(steps: { id: string; title: string }[]): Task {
  return {
    id: '4c5d6e7f-8a9b-4c0d-9e1f-2a3b4c5d6e7f',
    createdAt: '2026-03-01T10:00:00.000Z',
    title: 'Get ready',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'done',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    groups: [],
    steps: steps.map(({ id, title }) => ({
      id,
      title,
      estimateSeconds: 600,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'done',
      timeSpentSeconds: 600,
      finishedRounds: 0,
      finishedLoops: 0,
    })),
  };
}

function toRunHistoryDays({ events, tasks, kind, search }: RunHistoryInput) {
  return toHistoryDays({
    events,
    tasks,
    routines: [],
    dayAndTimeHistory,
    deviceTimeZone: 'UTC',
    now: '2026-03-03T12:00:00.000Z',
    filter: { search, kind, range: 'allTime' },
  });
}

function toRunEndEvent(
  changes: {
    runId: string;
    routineName: string;
    outcome: 'complete' | 'incomplete';
    doneStepCount?: number;
  },
  occurredAt: string
): ActivityEvent {
  const id = crypto.randomUUID();
  return { id, occurredAt, itemType: 'routine', itemId: routineId, eventType: 'runEnded', changes };
}

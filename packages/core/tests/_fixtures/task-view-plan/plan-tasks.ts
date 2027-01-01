import type { Repeat } from '../../../src/task/repeat.domain';
import type { Task } from '../../../src/task/task.domain';
import type { TaskView, TaskViewCondition } from '../../../src/task-view/task-view.domain';
import { toFittingSpan } from '../../../src/task-view-plan/fitting-span.helpers';
import { toPlanSource, toTaskViewPlanPage } from '../../../src/task-view-plan/plan-page.helpers';
import type {
  PlanPlace,
  PlanRow,
  TaskViewPlanInput,
} from '../../../src/task-view-plan/task-view-plan.domain';
import { toViewTask } from '../task-view/view-tasks';

type CalendarRule = Extract<Repeat, { type: 'dueDates' }>['rule'];

export const planView: TaskView = {
  id: '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c',
  createdAt: '2026-12-10T10:00:00.000Z',
  name: 'Cleaning',
  filter: { type: 'group', match: 'all', conditions: [] },
  sorts: [],
  manualOrder: [],
  limit: null,
};

export function toFilteredView(condition: Omit<TaskViewCondition, 'type'>): TaskView {
  const conditions = [{ type: 'condition' as const, ...condition }];
  return { ...planView, filter: { type: 'group', match: 'all', conditions } };
}

export function toPlanTask(
  [title, minutes, date]: [title: string, minutes: number, date: string | null],
  repeat: Repeat | null = null,
  fields: Partial<Task> = {}
): Task {
  const due = date === null ? null : { date, time: null, isOptional: false };
  const task = toViewTask({ title, due, repeat });
  const steps = task.steps.map(step => ({ ...step, estimateSeconds: minutes * 60 }));
  return { ...task, steps, ...fields };
}

export function onRule(rule: CalendarRule, fields: Partial<Repeat> = {}): Repeat {
  const repeat = { type: 'dueDates', rule, ifMissed: 'oweAll', ends: { type: 'never' } };
  return { ...repeat, ...fields } as Repeat;
}

export function toPlanInput(
  tasks: Task[],
  fields: Partial<TaskViewPlanInput> = {}
): TaskViewPlanInput {
  return {
    view: planView,
    tasks,
    routineTaskIds: [],
    skippedTasks: [],
    labels: [],
    dayAndTimeHistory: [],
    today: '2026-12-23',
    deviceTimeZone: 'America/New_York',
    now: '2026-12-23T15:00:00.000Z',
    ...fields,
  };
}

export function readFittingSpan(tasks: Task[]): string {
  const input = toPlanInput(tasks);
  return toFittingSpan(input);
}

export function openPlan(input: TaskViewPlanInput, place: Partial<PlanPlace> = {}) {
  const { chosenId = null, span = 'week', move = 0 } = place;
  const source = toPlanSource(input, { span, move });
  return toTaskViewPlanPage(source, chosenId);
}

export function readWeek(input: TaskViewPlanInput, move = 0): string[] {
  const { content } = openPlan(input, { move });
  const days = content.span === 'week' ? content.days : [];
  return days.map(({ name, dayOfMonth, timeText, rows }) => {
    const titles = rows.map(row => row.title).join(', ');
    return `${name} ${dayOfMonth} | ${titles} | ${timeText ?? 'no time'}`;
  });
}

export function readDates(input: TaskViewPlanInput, move = 0): string[] {
  const { content } = openPlan(input, { span: 'month', move });
  const cells = content.span === 'month' ? content.cells : [];
  return cells.filter(cell => cell.timeText !== null).map(cell => cell.id);
}

export function readCalendar(input: TaskViewPlanInput, place: Partial<PlanPlace>) {
  const { title, content } = openPlan(input, place);

  if (content.span === 'week') {
    throw new Error('A week has no calendar');
  }

  const times = content.cells.flatMap(({ name, timeText }) =>
    timeText === null ? [] : [`${name} | ${timeText}`]
  );
  const { cells, chosen } = content;
  return { title, cells, times, chosenTitle: chosen.title, rows: readRows(chosen.rows) };
}

export function readRows(rows: PlanRow[]): string[] {
  return rows.map(({ title, timesText, detail }) =>
    [title, timesText, detail].filter(text => text !== null).join(' | ')
  );
}

export function everyWeeks(interval: number): Task {
  const repeat = onRule({ frequency: 'weekly', interval, days: ['wednesday'] });
  return toPlanTask([`Every ${interval} weeks`, 5, '2026-12-23'], repeat);
}

export function everyMonths(interval: number): Task {
  const on = { type: 'day', day: 23 } as const;
  const repeat = onRule({ frequency: 'monthly', interval, on });
  return toPlanTask([`Every ${interval} months`, 5, '2026-12-23'], repeat);
}

export function toTimedTask(title: string, seconds: number, date: string): Task {
  const task = toPlanTask([title, 0, date]);
  const steps = task.steps.map(step => ({ ...step, estimateSeconds: seconds }));
  return { ...task, steps };
}

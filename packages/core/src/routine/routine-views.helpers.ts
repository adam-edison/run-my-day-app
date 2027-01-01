import { toUserDate } from '../day-and-time/user-date.helpers';
import type { Task } from '../task/task.domain';
import { isLockedStatus } from '../task/task-lock.helpers';
import { listPlayedTasks } from '../task-view/task-view-limit.helpers';
import { toTaskViewTasks } from '../task-view/task-view-tasks.helpers';
import type { TaskView, TaskViewContext, TaskViewGroup } from '../task-view/task-view.domain';
import type { RoutineView, SavedRoutine } from './routine.domain';
import type {
  MatchingView,
  MatchList,
  MatchSource,
  RoutineMembers,
  ViewTaskSource,
} from './routine-views.domain';

export function toRoutineViews<View extends MatchingView>(
  views: View[],
  source: ViewTaskSource
): (View & Pick<RoutineView, 'tasks' | 'playedTasks'>)[] {
  const members = toRoutineMembers(source.routines, source.views);
  const today = toUserDate(source.history, source.now);
  const moment = { history: source.history, now: source.now, today };
  return views.map(view => {
    const matches = listMatchingTasks(view, { ...source, members });
    const tasks = matches.filter(task => !isLockedStatus(task.status));
    return { ...view, tasks, playedTasks: listPlayedTasks(tasks, moment) };
  });
}

export function listMatchingTasks(
  view: MatchingView,
  { members, ...source }: MatchSource & { members: RoutineMembers }
): Task[] {
  const listMatches = createMatchList(source);
  const routineTaskIds = isRoutineUsed(view)
    ? toRoutineTaskIds(members, listMatches, view.id)
    : new Set<string>();
  return toMatchingTasks(view, source, routineTaskIds);
}

export function toRoutineMembers(routines: SavedRoutine[], views: TaskView[]): RoutineMembers {
  const entries = routines.flatMap(routine => routine.entries);
  const taskIds = entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
  const viewIds = entries.flatMap(entry => ('taskViewId' in entry ? [entry.taskViewId] : []));
  return { taskIds, views: views.filter(view => viewIds.includes(view.id)) };
}

export function toRoutineTaskIds(
  { taskIds, views }: RoutineMembers,
  listMatches: MatchList,
  askingViewId: string | null
): Set<string> {
  const others = views.filter(view => view.id !== askingViewId);
  const plainViews = others.filter(view => !isRoutineAsked(view.filter));
  const askingViews = others.filter(view => isRoutineAsked(view.filter));
  const none = new Set<string>();
  const plainMatches = plainViews.flatMap(view => listMatches(view, none));
  const reached = new Set([...taskIds, ...plainMatches]);
  const askingMatches = askingViews.flatMap(view => listMatches(view, reached));
  return new Set([...reached, ...askingMatches]);
}

function createMatchList(source: MatchSource): MatchList {
  return (view, routineTaskIds) => {
    const matches = toMatchingTasks(view, source, routineTaskIds);
    return matches.map(task => task.id);
  };
}

function toMatchingTasks(
  { filter, sorts, manualOrder }: MatchingView,
  { tasks, history, now, labels, skippedTasks }: MatchSource,
  routineTaskIds: ReadonlySet<string>
): Task[] {
  const context: TaskViewContext = { history, now, labels, routineTaskIds, skippedTasks };
  return toTaskViewTasks({ filter, sorts, manualOrder }, tasks, context);
}

function isRoutineUsed({ filter, sorts }: MatchingView): boolean {
  return isRoutineAsked(filter) || sorts.some(sort => sort.property === 'routine');
}

function isRoutineAsked(group: TaskViewGroup): boolean {
  return group.conditions.some(item =>
    item.type === 'group' ? isRoutineAsked(item) : item.property === 'routine'
  );
}

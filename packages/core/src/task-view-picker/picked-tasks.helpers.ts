import { toDayAndTimeHistory } from '../day-and-time/user-date.helpers';
import type { Task } from '../task/task.domain';
import type { TaskView } from '../task-view/task-view.domain';
import { toTaskViewTasks } from '../task-view/task-view-tasks.helpers';
import type { PickedTasksInput, SearchableTask, TaskViewChoice } from './task-view-picker.domain';

export function toPickedTasks<PickedTask extends Task>(
  input: PickedTasksInput<PickedTask>
): PickedTask[] {
  const viewTasks = toViewTasks(input);
  return toSearchedTasks(viewTasks, input.search);
}

export function toTaskViewChoices<PickedTask extends Task>(
  views: TaskView[],
  input: PickedTasksInput<PickedTask>
): TaskViewChoice[] {
  return views.map(view => {
    const viewTasks = toViewTasks({ ...input, view });
    return { id: view.id, name: view.name, count: viewTasks.length };
  });
}

export function toFoundChoices(choices: TaskViewChoice[], find: string): TaskViewChoice[] {
  const text = find.trim().toLocaleLowerCase();
  return choices.filter(choice => choice.name.toLocaleLowerCase().includes(text));
}

export function toSearchedTasks<SearchedTask extends SearchableTask>(
  tasks: SearchedTask[],
  search: string
): SearchedTask[] {
  const text = search.trim().toLocaleLowerCase();
  return tasks.filter(task => {
    const titles = [task.title, ...task.steps.map(step => step.title)];
    return titles.some(title => title.toLocaleLowerCase().includes(text));
  });
}

function toViewTasks<PickedTask extends Task>({
  tasks,
  view,
  routineTaskIds,
  dayAndTimeHistory,
  deviceTimeZone,
  now,
}: PickedTasksInput<PickedTask>): PickedTask[] {
  if (view === null) {
    return tasks;
  }

  const history = toDayAndTimeHistory(dayAndTimeHistory, deviceTimeZone);
  const context = { history, now, routineTaskIds: new Set(routineTaskIds) };
  return toTaskViewTasks(view, tasks, context);
}

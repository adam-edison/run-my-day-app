import type { StepTreeItem } from '../task/step-group.domain';
import { toStepTree } from '../task/step-tree.helpers';
import type { StepGroup } from '../task/task.domain';
import { toGroupEstimateSeconds, toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { toTasksWithinLimit } from '../task-view/task-view-limit.helpers';
import { toRoutineEstimateSeconds } from './routine-estimate.helpers';
import type {
  OutlineEntry,
  OutlineLine,
  OutlinePlace,
  OutlineRoutine,
  OutlineStep,
  OutlineTask,
  OutlineTaskPlace,
} from './routine-outline.domain';

export function toRoutineOutline(routine: OutlineRoutine, place: OutlinePlace): OutlineLine[] {
  const lines = toRoutineLines({ routine, key: routine.id, depth: 0, trail: [] });
  return markPlace(lines, place);
}

export function toTaskOutline(task: OutlineTask, place: OutlinePlace): OutlineLine[] {
  const lines = toTaskLines({ task, key: task.id, depth: 0, trail: [] });
  return markPlace(lines, place);
}

function markPlace(lines: OutlineLine[], place: OutlinePlace): OutlineLine[] {
  const index = lines.findIndex(line => line.kind === place.kind && line.id === place.id);
  return lines.map((line, position) => ({ ...line, isHere: position === index }));
}

function toRoutineLines(input: {
  routine: OutlineRoutine;
  key: string;
  depth: number;
  trail: string[];
}): OutlineLine[] {
  const { routine, key, depth, trail } = input;
  const line: OutlineLine = {
    key,
    depth,
    kind: 'routine',
    id: routine.id,
    taskId: '',
    name: routine.name,
    loopCount: null,
    estimateSeconds: toRoutineEstimateSeconds(routine.entries),
    isHere: false,
    trail,
  };
  const inner = [...trail, routine.id];
  const entryLines = routine.entries.flatMap(entry =>
    toEntryLines({ entry, depth: depth + 1, trail: inner })
  );
  return [line, ...entryLines];
}

function toEntryLines(input: {
  entry: OutlineEntry;
  depth: number;
  trail: string[];
}): OutlineLine[] {
  const { entry, depth, trail } = input;

  if ('view' in entry) {
    return toViewLines(entry, depth, trail);
  }

  return 'task' in entry
    ? toTaskLines({ task: entry.task, key: entry.id, depth, trail })
    : toRoutineLines({ routine: entry.routine, key: entry.id, depth, trail });
}

function toViewLines(
  { id: key, view }: Extract<OutlineEntry, { view: unknown }>,
  depth: number,
  trail: string[]
): OutlineLine[] {
  const line: OutlineLine = {
    key,
    depth,
    kind: 'view',
    id: view.id,
    taskId: '',
    name: view.name,
    loopCount: null,
    estimateSeconds: toRoutineEstimateSeconds([{ view }]),
    isHere: false,
    trail,
  };
  const tasks = toTasksWithinLimit(view.tasks, view.limit);
  const taskLines = tasks.flatMap(task =>
    toTaskLines({ task, key: `${key}:${task.id}`, depth: depth + 1, trail })
  );
  return [line, ...taskLines];
}

function toTaskLines(input: {
  task: OutlineTask;
  key: string;
  depth: number;
  trail: string[];
}): OutlineLine[] {
  const { task, key, depth, trail } = input;
  const line: OutlineLine = {
    key,
    depth,
    kind: 'task',
    id: task.id,
    taskId: task.id,
    name: task.title,
    loopCount: null,
    estimateSeconds: toTaskEstimateSeconds(task.steps, task.groups),
    isHere: false,
    trail,
  };
  const items = toStepTree(task.groups, task.steps);
  const place = { task, key, trail };
  return [line, ...items.flatMap(item => toItemLines(item, place, depth + 1))];
}

function toItemLines(
  item: StepTreeItem<StepGroup, OutlineStep>,
  place: OutlineTaskPlace,
  depth: number
): OutlineLine[] {
  if (item.type === 'step') {
    return [toStepLine(item.step, place, depth)];
  }

  const line = toGroupLine(item.group, place, depth);
  return [line, ...item.items.flatMap(inner => toItemLines(inner, place, depth + 1))];
}

function toGroupLine(
  group: StepGroup,
  { task, key, trail }: OutlineTaskPlace,
  depth: number
): OutlineLine {
  return {
    key: `${key}:${group.id}`,
    depth,
    kind: 'group',
    id: group.id,
    taskId: task.id,
    name: group.name,
    loopCount: group.loopCount > 1 ? group.loopCount : null,
    estimateSeconds: toGroupEstimateSeconds(task.steps, task.groups, group),
    isHere: false,
    trail,
  };
}

function toStepLine(
  step: OutlineStep,
  { task, key, trail }: OutlineTaskPlace,
  depth: number
): OutlineLine {
  const number = task.steps.indexOf(step) + 1;
  return {
    key: `${key}:${step.id}`,
    depth,
    kind: 'step',
    id: step.id,
    taskId: task.id,
    name: step.title.trim() === '' ? `Step ${number}` : step.title.trim(),
    loopCount: step.loopCount > 1 ? step.loopCount : null,
    estimateSeconds: step.estimateSeconds * step.loopCount,
    isHere: false,
    trail,
  };
}

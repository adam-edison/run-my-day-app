import { toPlacedGroups } from '../task/step-group-rules.helpers';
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
  const inTask = { task, key, trail };
  const groups = toPlacedGroups(task.groups, task.steps);
  const stepLines = task.steps.flatMap((step, index) => {
    const starting = groups.filter(group => group.position === index);
    const groupLines = starting.map(group => toGroupLine(group, inTask, depth + 1));
    const stepDepth = step.groupId === null ? depth + 1 : depth + 2;
    return [...groupLines, toStepLine({ step, index }, inTask, stepDepth)];
  });
  const lastGroups = groups.filter(group => group.position >= task.steps.length);
  const lastLines = lastGroups.map(group => toGroupLine(group, inTask, depth + 1));
  return [line, ...stepLines, ...lastLines];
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
    estimateSeconds: toGroupEstimateSeconds(task.steps, group),
    isHere: false,
    trail,
  };
}

function toStepLine(
  { step, index }: { step: OutlineStep; index: number },
  { task, key, trail }: OutlineTaskPlace,
  depth: number
): OutlineLine {
  return {
    key: `${key}:${step.id}`,
    depth,
    kind: 'step',
    id: step.id,
    taskId: task.id,
    name: step.title.trim() === '' ? `Step ${index + 1}` : step.title.trim(),
    loopCount: step.loopCount > 1 ? step.loopCount : null,
    estimateSeconds: step.estimateSeconds * step.loopCount,
    isHere: false,
    trail,
  };
}

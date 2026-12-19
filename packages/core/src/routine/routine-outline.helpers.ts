import { toTaskEstimateSeconds } from '../task/task-estimate.helpers';
import { toRoutineEstimateSeconds } from './routine-estimate.helpers';
import type {
  OutlineEntry,
  OutlineLine,
  OutlinePlace,
  OutlineRoutine,
  OutlineTask,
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
  return 'task' in entry
    ? toTaskLines({ task: entry.task, key: entry.id, depth, trail })
    : toRoutineLines({ routine: entry.routine, key: entry.id, depth, trail });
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
    estimateSeconds: toTaskEstimateSeconds(task.steps),
    isHere: false,
    trail,
  };
  const stepLines = task.steps.map((step, index): OutlineLine => ({
    key: `${key}:${step.id}`,
    depth: depth + 1,
    kind: 'step',
    id: step.id,
    taskId: task.id,
    name: step.title.trim() === '' ? `Step ${index + 1}` : step.title.trim(),
    loopCount: step.loopCount > 1 ? step.loopCount : null,
    estimateSeconds: step.estimateSeconds * step.loopCount,
    isHere: false,
    trail,
  }));
  return [line, ...stepLines];
}

import { toTaskTexts } from '../../../src/announcement/announcement';
import type { SavedRoutine } from '../../../src/routine/routine';
import type { Task } from '../../../src/task/task';
import { toRoutine } from '../routine-editor/ready-routine-editor';

export function toSavedRoutine(name: string, tasks: Task[]): SavedRoutine {
  const entries = tasks.map(task => ({ id: `${task.id}-entry`, taskId: task.id }));
  return { ...toRoutine(name, []), entries };
}

export function toTextsByTask(tasks: Task[]): Map<string, string[]> {
  return new Map(tasks.map(task => [task.id, toTaskTexts(task)]));
}

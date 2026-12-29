import type { Routine } from '../routine/routine.domain';
import type { Step, Task } from '../task/task.domain';

export type RunSource =
  | { type: 'routine'; id: string }
  | { type: 'task'; id: string }
  | { type: 'step'; id: string; taskId: string }
  | { type: 'block'; id: string };

export type RunContent =
  | { type: 'routine'; routine: Routine }
  | { type: 'task'; task: Task }
  | { type: 'step'; task: Task; step: Step };

export type RunContentResult =
  { type: 'loaded'; content: RunContent } | { type: 'rejected'; rejection: string };

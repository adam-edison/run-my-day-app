import type { StepGroup } from '../task/task.domain';

export type OutlineKind = 'routine' | 'task' | 'group' | 'step';

export interface OutlinePlace {
  kind: 'routine' | 'task';
  id: string;
}

export interface OutlineStep {
  id: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  groupId: string | null;
}

export interface OutlineTask {
  id: string;
  title: string;
  groups: StepGroup[];
  steps: OutlineStep[];
}

export interface OutlineTaskPlace {
  task: OutlineTask;
  key: string;
  trail: string[];
}

export type OutlineEntry =
  { id: string; task: OutlineTask } | { id: string; routine: OutlineRoutine };

export interface OutlineRoutine {
  id: string;
  name: string;
  entries: OutlineEntry[];
}

export interface OutlineLine {
  key: string;
  depth: number;
  kind: OutlineKind;
  id: string;
  taskId: string;
  name: string;
  loopCount: number | null;
  estimateSeconds: number;
  isHere: boolean;
  trail: string[];
}

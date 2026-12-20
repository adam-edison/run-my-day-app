export type OutlineKind = 'routine' | 'task' | 'step';

export interface OutlinePlace {
  kind: 'routine' | 'task';
  id: string;
}

export interface OutlineStep {
  id: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
}

export interface OutlineTask {
  id: string;
  title: string;
  steps: OutlineStep[];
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

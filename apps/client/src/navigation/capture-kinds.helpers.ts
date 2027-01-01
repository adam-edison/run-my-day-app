import type { StepAdder } from '../task/step-adder.domain';
import type { CaptureKind, SavedKind } from './capture.domain';

export const listPaths = {
  task: '/tasks',
  routine: '/routines',
  block: '/blocks',
} as const;

export function toPageKind(pathname: string): SavedKind | null {
  const kinds = ['routine', 'block'] as const;
  return kinds.find(kind => listPaths[kind] === pathname) ?? null;
}

export function toCaptureKinds(stepAdder: StepAdder | null): CaptureKind[] {
  if (stepAdder === null) {
    return ['task', 'routine', 'block'];
  }

  if (stepAdder.place === null) {
    return ['step', 'group', 'task'];
  }

  return stepAdder.canAddGroup ? ['step', 'group'] : ['step'];
}

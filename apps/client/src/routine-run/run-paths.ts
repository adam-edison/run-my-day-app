import type { RunSource, RunStep } from '@run-my-day/core/routine-run';
import type { Href } from 'expo-router';

export function toRunPath(source: RunSource): Href {
  return `${toSourcePath(source)}/run`;
}

export function toRunStepsPath(source: RunSource): Href {
  return `${toSourcePath(source)}/run/steps`;
}

export function isRunPath(pathname: string): boolean {
  return pathname.endsWith('/run') || pathname.endsWith('/run/steps');
}

export function toStepPath({ taskId, stepId }: Pick<RunStep, 'taskId' | 'stepId'>): Href {
  return toSourcePath({ type: 'step', taskId, id: stepId });
}

export function toStartPath(source: RunSource): Href {
  if (source.type === 'block') {
    return '/blocks';
  }

  return source.type === 'routine' ? '/routines' : toSourcePath(source);
}

function toSourcePath(source: RunSource) {
  if (source.type === 'routine') {
    return `/routines/${source.id}` as const;
  }

  if (source.type === 'block') {
    return `/blocks/${source.id}` as const;
  }

  return source.type === 'task'
    ? (`/tasks/${source.id}` as const)
    : (`/tasks/${source.taskId}/steps/${source.id}` as const);
}

import type { RunSource } from '@run-my-day/core/routine-run';
import type { Href } from 'expo-router';

export function toRunPath(source: RunSource): Href {
  return `${toSourcePath(source)}/run`;
}

export function toRunStepsPath(source: RunSource): Href {
  return `${toSourcePath(source)}/run/steps`;
}

export function toStartPath(source: RunSource): Href {
  return source.type === 'routine' ? '/routines' : toSourcePath(source);
}

function toSourcePath(source: RunSource) {
  if (source.type === 'routine') {
    return `/routines/${source.id}` as const;
  }

  return source.type === 'task'
    ? (`/tasks/${source.id}` as const)
    : (`/tasks/${source.taskId}/steps/${source.id}` as const);
}

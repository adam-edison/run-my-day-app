import { toRoutineOwner } from './inner-run.helpers';
import type { RoutineRunContext } from './routine-run.domain';
import { toCurrentEndsAt } from './run-time.helpers';

const MILLISECONDS_PER_SECOND = 1000;

export function toExtendedContents(context: RoutineRunContext, now: number, addedSeconds: number) {
  const step = context.steps[context.currentIndex];

  if (step === undefined) {
    return {};
  }

  const { taskId, stepId } = step;
  const overtime = Math.max(0, (context.pausedAt ?? now) - toCurrentEndsAt(context));
  const added = addedSeconds * MILLISECONDS_PER_SECOND;
  const occurredAt = new Date(now).toISOString();
  return {
    ...context,
    extendedMilliseconds: context.extendedMilliseconds + overtime + added,
    extensions: [
      ...context.extensions,
      { taskId, stepId, occurredAt, addedSeconds, ...toRoutineOwner(step) },
    ],
  };
}

export function toCurrentCountsFrom({
  currentStartedAt,
  extensions,
}: Pick<RoutineRunContext, 'currentStartedAt' | 'extensions'>): number {
  const lastExtension = extensions.at(-1);

  if (lastExtension === undefined) {
    return currentStartedAt;
  }

  const extendedAt = Date.parse(lastExtension.occurredAt);
  return Math.max(currentStartedAt, extendedAt);
}

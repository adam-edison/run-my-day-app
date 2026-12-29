import type { RunLinePhase, RunPart } from './run-outline.domain';

export function toStepPhase(
  { index, backgroundEndsAt }: RunPart,
  parts: RunPart[],
  currentIndex: number
): RunLinePhase {
  if (index === currentIndex) {
    return 'current';
  }

  return backgroundEndsAt === null ? toContainerPhase(parts, currentIndex) : 'background';
}

export function toContainerPhase(
  parts: RunPart[],
  currentIndex: number
): Exclude<RunLinePhase, 'current' | 'background'> {
  return parts.every(({ index }) => index < currentIndex) ? toEndedPhase(parts) : 'left';
}

export function toEndedPhase(parts: RunPart[]): 'done' | 'skipped' {
  const lastLoops = parts.filter(({ step, index }) =>
    parts.every(
      later =>
        later.index <= index ||
        later.step.entryKey !== step.entryKey ||
        later.step.stepId !== step.stepId
    )
  );
  return lastLoops.every(({ isSkipped }) => isSkipped) ? 'skipped' : 'done';
}

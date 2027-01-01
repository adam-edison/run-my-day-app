import type { StepRowFrameProps, StepRowLook } from './step-list-row.domain';

export function toRowLook(
  { key, outerGroupKeys }: StepRowFrameProps['row'],
  { dragged }: StepRowFrameProps['list']
): StepRowLook {
  const target = dragged?.target ?? null;

  if (dragged?.key === key) {
    const landingLevel = target === null ? null : target.level;
    return { isHeld: true, isTarget: false, level: landingLevel ?? 0, landingLevel };
  }

  const isTarget = target !== null && target.groupKey === key;
  return { isHeld: false, isTarget, level: outerGroupKeys.length, landingLevel: null };
}

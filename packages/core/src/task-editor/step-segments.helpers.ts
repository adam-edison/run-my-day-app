import type { StepDraft, StepSegment } from './step-draft.domain';

export function toStepSegments(steps: StepDraft[]): StepSegment[] {
  return steps.reduce<StepSegment[]>((segments, step, index) => {
    const last = segments.at(-1);
    if (last !== undefined && last.groupKey === step.groupId) {
      return [...segments.slice(0, -1), { ...last, steps: [...last.steps, step] }];
    }
    return [...segments, { groupKey: step.groupId, start: index, steps: [step] }];
  }, []);
}

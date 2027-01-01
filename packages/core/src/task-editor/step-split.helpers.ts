import { toCopiedStartSounds } from '../task/start-sound.helpers';
import { freshProgress } from '../task/step-loops.helpers';
import { taskTitleSchema } from '../task/task.domain';
import { toLimitSeconds } from '../task-view/task-view-limit.helpers';
import type { TaskViewLimit } from '../task-view/task-view.domain';
import type { StepDraft } from './step-draft.domain';
import {
  toPlacesOf,
  toStepItems,
  withItemsAt,
  withoutKeys,
  withStepItems,
} from './step-items.helpers';
import {
  fewestStepParts,
  type StepPart,
  type StepSplit,
  type StepSplitError,
} from './step-split.domain';
import { toStepAddErrors } from './task-changes.helpers';
import type { TaskDraft } from './task-editor.domain';

const SECONDS_PER_MINUTE = 60;

export function toStepPartCount(estimateSeconds: number, limit: TaskViewLimit | null): number {
  const fittingCount =
    limit?.unit === 'minutes' ? Math.ceil(estimateSeconds / toLimitSeconds(limit)) : 0;
  return Math.max(fewestStepParts, fittingCount);
}

export function toStepParts({ title, estimateSeconds }: StepPart, count: number): StepPart[] {
  const unitSeconds = estimateSeconds >= count * SECONDS_PER_MINUTE ? SECONDS_PER_MINUTE : 1;
  const unitCount = Math.floor(estimateSeconds / unitSeconds);
  const fewestUnits = Math.floor(unitCount / count);
  const longerCount = unitCount % count;
  return Array.from({ length: count }, (_part, index) => {
    const units = index < longerCount ? fewestUnits + 1 : fewestUnits;
    const secondsLeftOver = index === count - 1 ? estimateSeconds % unitSeconds : 0;
    return {
      title: `${title} ${index + 1}`,
      estimateSeconds: units * unitSeconds + secondsLeftOver,
    };
  });
}

export function changeStepPartCount(step: StepPart, parts: StepPart[], count: number): StepPart[] {
  return toStepParts(step, count).map((part, index) => ({
    ...part,
    title: parts[index]?.title ?? part.title,
  }));
}

export function splitStepDraft(draft: TaskDraft, { key, parts, toKey }: StepSplit): TaskDraft {
  const items = toStepItems(draft);
  const [place] = toPlacesOf(items, key);
  const step = draft.steps.find(candidate => candidate.key === key);

  if (place === undefined || step === undefined) {
    return draft;
  }

  const added = parts.map(({ title, estimateSeconds }, index) => {
    const kept = index === 0 ? step : toNextPart(step, toKey);
    return {
      type: 'step' as const,
      step: { ...kept, title: title.trim(), estimateSeconds },
    };
  });
  const others = withoutKeys(items, [key]);
  const split = withItemsAt(others, added, place);
  return withStepItems(draft, split);
}

export function toStepSplitErrors(draft: TaskDraft, split: StepSplit): StepSplitError[] {
  const nameErrors = split.parts.flatMap(({ title }, partIndex) => {
    const issues = taskTitleSchema.safeParse(title).error?.issues ?? [];
    return issues.slice(0, 1).map(({ message }) => ({ partIndex, message }));
  });

  if (nameErrors.length > 0) {
    return nameErrors;
  }

  const splitDraft = splitStepDraft(draft, split);
  const messages = toStepAddErrors(splitDraft);
  return messages.map(message => ({ partIndex: null, message }));
}

function toNextPart(step: StepDraft, toKey: () => string): StepDraft {
  const key = toKey();
  const { status, timeSpentSeconds, elapsedSeconds } = freshProgress;
  const startSounds = toCopiedStartSounds(step, key, toKey);
  return { ...step, ...startSounds, key, status, timeSpentSeconds, elapsedSeconds };
}

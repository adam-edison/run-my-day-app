import type { StepDraft, StepGroupDraft } from './step-draft.domain';
import { toItemSteps, toStepItems, toTopmostItems } from './step-items.helpers';

export function toGroupDeleteMessage(
  groups: StepGroupDraft[],
  steps: StepDraft[],
  selectedKeys: string[]
): string {
  const items = toStepItems({ groups, steps });
  const selected = toTopmostItems(items, selectedKeys);
  const selectedGroups = selected.filter(item => item.type === 'group');
  const stepCount = selectedGroups.flatMap(toItemSteps).length;

  if (stepCount === 0) {
    return '';
  }

  const plainStepCount = selected.length - selectedGroups.length;
  const [only] = selectedGroups;
  const stepsText = toCountText(stepCount, 'step');
  const isOneGroup = selectedGroups.length === 1 && only !== undefined;
  const groupText = isOneGroup
    ? `the group "${only.group.name}"`
    : `${selectedGroups.length} groups`;
  const ownStepsText = `${isOneGroup ? 'its' : 'their'} ${stepsText}`;
  return plainStepCount === 0
    ? `Delete ${groupText} and ${ownStepsText}?`
    : `Delete ${groupText}, ${ownStepsText}, and ${toCountText(plainStepCount, 'other step')}?`;
}

function toCountText(count: number, name: string): string {
  return count === 1 ? `1 ${name}` : `${count} ${name}s`;
}

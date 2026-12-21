import type { StepDraft, StepGroupDraft } from './step-draft.domain';

export function toGroupDeleteMessage(
  groups: StepGroupDraft[],
  steps: StepDraft[],
  selectedKeys: string[]
): string {
  const selectedGroups = groups.filter(group => selectedKeys.includes(group.key));
  if (selectedGroups.length === 0) {
    return '';
  }
  const groupKeys = selectedGroups.map(group => group.key);
  const stepCount = steps.filter(
    step => step.groupId !== null && groupKeys.includes(step.groupId)
  ).length;

  if (stepCount === 0) {
    return '';
  }

  const plainSteps = steps.filter(
    step =>
      selectedKeys.includes(step.key) &&
      (step.groupId === null || !groupKeys.includes(step.groupId))
  );
  const [only] = selectedGroups;
  const stepsText = toCountText(stepCount, 'step');
  const isOneGroup = selectedGroups.length === 1 && only !== undefined;
  const groupText = isOneGroup ? `the group "${only.name}"` : `${selectedGroups.length} groups`;
  const ownStepsText = `${isOneGroup ? 'its' : 'their'} ${stepsText}`;
  return plainSteps.length === 0
    ? `Delete ${groupText} and ${ownStepsText}?`
    : `Delete ${groupText}, ${ownStepsText}, and ${toCountText(plainSteps.length, 'other step')}?`;
}

function toCountText(count: number, name: string): string {
  return count === 1 ? `1 ${name}` : `${count} ${name}s`;
}

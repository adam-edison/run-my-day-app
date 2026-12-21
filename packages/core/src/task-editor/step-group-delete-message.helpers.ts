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

  const [only] = selectedGroups;
  const stepsText = stepCount === 1 ? '1 step' : `${stepCount} steps`;
  if (selectedGroups.length === 1 && only !== undefined) {
    return `Delete the group "${only.name}" and its ${stepsText}?`;
  }
  return `Delete ${selectedGroups.length} groups and their ${stepsText}?`;
}

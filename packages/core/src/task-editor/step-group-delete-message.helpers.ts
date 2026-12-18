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
  const [only] = selectedGroups;
  if (selectedGroups.length === 1 && only !== undefined) {
    const stepsText = stepCount === 1 ? 'its 1 step' : `its ${stepCount} steps`;
    return `Delete the group "${only.name}" and ${stepsText}?`;
  }
  return `Delete ${selectedGroups.length} groups and their ${stepCount} steps?`;
}

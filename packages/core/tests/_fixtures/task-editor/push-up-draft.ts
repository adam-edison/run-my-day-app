import type { StepDraft, StepGroupDraft } from '../../../src/task-editor/step-draft.domain';
import type { TaskDraft } from '../../../src/task-editor/task-editor.domain';
import { toStepTree } from '../../../src/task/step-tree.helpers';
import type { StepTreeItem } from '../../../src/task/step-group.domain';
import { toGroupedStep } from './grouped-step';
import { toTaskDraft } from './task-draft';

const setGroup = { key: 'Set', name: 'Set', loopCount: 3, position: 0 };

const repGroup = {
  key: 'Rep',
  name: 'Rep',
  loopCount: 10,
  position: 0,
  parentGroupId: 'Set',
};

export function toPushUpDraft(): TaskDraft {
  const steps = [
    toGroupedStep('Down', 'Rep'),
    toGroupedStep('Up', 'Rep'),
    toGroupedStep('Rest', 'Set'),
    toGroupedStep('Stretch', null),
  ];
  return toTaskDraft(steps, [setGroup, repGroup]);
}

export function toTreeText({ groups, steps }: Pick<TaskDraft, 'groups' | 'steps'>): string {
  const identified = groups.map(group => ({ ...group, id: group.key }));
  return toStepTree(identified, steps).map(toItemText).join(', ');
}

function toItemText(item: StepTreeItem<StepGroupDraft & { id: string }, StepDraft>): string {
  return item.type === 'step'
    ? item.step.title
    : `${item.group.name} (${item.items.map(toItemText).join(', ')})`;
}

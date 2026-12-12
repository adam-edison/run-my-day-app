import { taskPrioritySchema } from '@run-my-day/core/task';

import { ChoiceGroup } from '../../form/components/ChoiceGroup.component';
import type { PriorityChoiceProps } from '../task.domain';
import { TASK_PRIORITY_LABELS } from '../task.messages';

const priorityOptions = taskPrioritySchema.options.map(value => ({
  value,
  label: TASK_PRIORITY_LABELS[value],
  isDisabled: false,
}));

export function PriorityChoice({ priority, canEdit, onChangePriority }: PriorityChoiceProps) {
  return (
    <ChoiceGroup
      label="Priority"
      options={priorityOptions}
      chosen={priority}
      canEdit={canEdit}
      onChoose={onChangePriority}
    />
  );
}

import { toCountText } from '@run-my-day/core/task';

import type { CategoryPickRowProps } from '../label-picker.domain';
import { LabelPickRow } from './LabelPickRow.component';

export function CategoryPickRow({ label, list, categoryId, onChoose }: CategoryPickRowProps) {
  return (
    <LabelPickRow
      label={label}
      info={toCountText(list.taskCounts[label.id] ?? 0, 'task')}
      role="radio"
      isChosen={label.id === categoryId}
      onPress={() => onChoose(label.id)}
    />
  );
}

import { repeatEndsChoiceSchema } from '@run-my-day/core/task';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import type { RepeatEndsChoiceProps } from '../repeat.domain';
import { REPEAT_ENDS_CHOICES } from '../task.messages';

export function RepeatEndsChoice({
  repeat,
  isLabelShown,
  canEdit,
  onChangeRepeat,
}: RepeatEndsChoiceProps) {
  return (
    <ChoiceField
      label="Repeat ends"
      isCompact
      isLabelShown={isLabelShown}
      choices={REPEAT_ENDS_CHOICES}
      selectedValue={repeat.ends}
      emptyLabel="Endless"
      disabled={!canEdit}
      onChoose={value => onChangeRepeat({ ...repeat, ends: repeatEndsChoiceSchema.parse(value) })}
    />
  );
}

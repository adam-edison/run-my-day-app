import { repeatPresetSchema } from '@run-my-day/core/task';

import { ChoiceField } from '../../form/components/ChoiceField.component';
import type { RepeatFieldProps } from '../due.domain';

export function RepeatField({ preset, choices, canEdit, onChoosePreset }: RepeatFieldProps) {
  return (
    <ChoiceField
      label="Repeat"
      choices={choices}
      selectedValue={preset}
      emptyLabel="Does not repeat"
      disabled={!canEdit}
      clearLabel="Remove the repeat"
      onChoose={value => {
        const chosen = repeatPresetSchema.parse(value);
        onChoosePreset(chosen);
      }}
      onClear={preset === 'none' ? undefined : () => onChoosePreset('none')}
    />
  );
}

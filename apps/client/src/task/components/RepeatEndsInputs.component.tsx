import { FormField } from '../../form/components/FormField.component';
import type { RepeatEndsFieldsProps } from '../repeat.domain';

export function RepeatEndsInputs({ repeat, canEdit, onChangeRepeat }: RepeatEndsFieldsProps) {
  if (repeat.ends === 'onDate') {
    return (
      <FormField
        label="End date"
        isLabelShown={false}
        placeholder="End date, YYYY-MM-DD"
        value={repeat.endDate}
        editable={canEdit}
        onChangeText={endDate => onChangeRepeat({ ...repeat, endDate })}
      />
    );
  }

  if (repeat.ends === 'afterCount') {
    return (
      <FormField
        label="Times left"
        isLabelShown={false}
        placeholder="Times left"
        value={repeat.endCount}
        keyboardType="number-pad"
        editable={canEdit}
        onChangeText={endCount => onChangeRepeat({ ...repeat, endCount })}
      />
    );
  }

  return null;
}

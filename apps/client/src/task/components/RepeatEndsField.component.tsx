import { ChoiceField } from '../../form/components/ChoiceField.component';
import { type RepeatEndsFieldProps, repeatEndsChoices } from '../due.domain';
import { RepeatEndsInput } from './RepeatEndsInput.component';

export function RepeatEndsField(props: RepeatEndsFieldProps) {
  const { ends, canEdit, onChooseEnds } = props;

  return (
    <>
      <ChoiceField
        label="Repeat ends"
        choices={repeatEndsChoices}
        selectedValue={ends.choice}
        emptyLabel="Endless"
        disabled={!canEdit}
        onChoose={onChooseEnds}
      />
      <RepeatEndsInput {...props} />
    </>
  );
}

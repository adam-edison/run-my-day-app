import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { type RepeatEndsFieldProps, repeatEndsChoices } from '../repeat.domain';
import { RepeatEndsInput } from './RepeatEndsInput.component';

export function RepeatEndsField(props: RepeatEndsFieldProps) {
  const { ends, note, canEdit, onChooseEnds } = props;

  return (
    <>
      <ChoiceField
        label="Repeat ends"
        choices={repeatEndsChoices}
        selectedValue={ends.choice}
        emptyLabel="Endless"
        disabled={!canEdit}
        isDense
        onChoose={onChooseEnds}
      />
      <RepeatEndsInput {...props} />
      {note !== null && <ThemedText variant="muted">{note}</ThemedText>}
    </>
  );
}

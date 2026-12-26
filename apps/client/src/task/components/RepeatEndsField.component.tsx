import { ChoiceRow } from '../../form/components/ChoiceRow.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { RowNote } from '../../layout/components/RowNote.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { type RepeatEndsFieldProps, repeatEndsChoices } from '../repeat.domain';
import { RepeatEndCountDialog } from './RepeatEndCountDialog.component';
import { RepeatEndDateDialog } from './RepeatEndDateDialog.component';

export function RepeatEndsField({
  ends,
  boxText,
  error,
  note,
  calendar,
  count,
  buttonRef,
  canEdit,
  onChooseEnds,
}: RepeatEndsFieldProps) {
  return (
    <>
      <ChoiceRow
        label="Repeat ends"
        valueText={boxText}
        buttonRef={buttonRef}
        choices={repeatEndsChoices}
        selectedValue={ends.choice}
        isDisabled={!canEdit}
        isChosenAfterClose
        onChoose={onChooseEnds}
      />
      {error !== null && (
        <RowNote>
          <FormErrorMessage message={error} />
        </RowNote>
      )}
      {note !== null && (
        <RowNote>
          <ThemedText variant="muted">{note}</ThemedText>
        </RowNote>
      )}
      {calendar.isOpen && (
        <RepeatEndDateDialog {...calendar} endDate={ends.date} canEdit={canEdit} />
      )}
      {count.isOpen && <RepeatEndCountDialog {...count} />}
    </>
  );
}

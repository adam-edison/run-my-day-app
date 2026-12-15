import { ChoiceField } from '../../form/components/ChoiceField.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { type RepeatEndsFieldProps, repeatEndsChoices } from '../repeat.domain';
import { RepeatEndCountDialog } from './RepeatEndCountDialog.component';
import { RepeatEndDateDialog } from './RepeatEndDateDialog.component';
import { RepeatField } from './RepeatField.component';

export function RepeatEndsField({
  repeat,
  ends,
  boxText,
  error,
  note,
  calendar,
  count,
  canEdit,
  onChooseEnds,
}: RepeatEndsFieldProps) {
  return (
    <>
      <RepeatField {...repeat} canEdit={canEdit} />
      <ChoiceField
        label="Repeat ends"
        choices={repeatEndsChoices}
        selectedValue={ends.choice}
        emptyLabel="Endless"
        shownValue={boxText}
        errorMessage={error}
        disabled={!canEdit}
        isStacked
        isChosenAfterClose
        onChoose={onChooseEnds}
      />
      {note !== null && <ThemedText variant="muted">{note}</ThemedText>}
      {calendar.isOpen && (
        <RepeatEndDateDialog {...calendar} endDate={ends.date} canEdit={canEdit} />
      )}
      {count.isOpen && <RepeatEndCountDialog {...count} canEdit={canEdit} />}
    </>
  );
}

import { ChoiceRow } from '../../form/components/ChoiceRow.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { OptionRow } from '../../layout/components/OptionRow.component';
import { RowNote } from '../../layout/components/RowNote.component';
import { type CustomRepeatPageProps, repeatTypeChoices, toChoiceLabel } from '../repeat.domain';
import { RepeatEveryRow } from './RepeatEveryRow.component';
import { RepeatSpecificDates } from './RepeatSpecificDates.component';
import { RepeatUnitRows } from './RepeatUnitRows.component';

export function RepeatCustomPage(props: CustomRepeatPageProps) {
  const { draft, error, summary, canEdit, onChooseType } = props;
  const isSpecificDates = draft.type === 'specificDates';

  return (
    <>
      <ChoiceRow
        label="Repeat by"
        valueText={toChoiceLabel(repeatTypeChoices, draft.type)}
        choices={repeatTypeChoices}
        selectedValue={draft.type}
        isDisabled={!canEdit}
        onChoose={onChooseType}
      />
      {isSpecificDates ? <RepeatSpecificDates {...props} /> : <RepeatEveryRow {...props} />}
      {draft.type === 'dueDates' && <RepeatUnitRows {...props} />}
      {summary !== '' && <OptionRow label="" info={summary} />}
      {error !== null && (
        <RowNote>
          <FormErrorMessage message={error} />
        </RowNote>
      )}
    </>
  );
}

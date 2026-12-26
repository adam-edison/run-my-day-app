import { ChoiceRow } from '../../form/components/ChoiceRow.component';
import { SwitchRow } from '../../form/components/SwitchRow.component';
import { RowNote } from '../../layout/components/RowNote.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import {
  type CustomRepeatPageProps,
  monthDayHint,
  skipWeekendsHint,
  toChoiceLabel,
} from '../repeat.domain';
import { RepeatDays } from './RepeatDays.component';

export function RepeatUnitRows(props: CustomRepeatPageProps) {
  const { draft, monthlyOnChoices, canEdit, onToggleSkipWeekends, onChooseMonthlyOn } = props;

  if (draft.unit === 'weeks') {
    return <RepeatDays {...props} />;
  }

  if (draft.unit === 'days') {
    return (
      <>
        <SwitchRow
          label="Skip weekends"
          isOn={draft.skipWeekends}
          isDisabled={!canEdit}
          onChange={onToggleSkipWeekends}
        />
        <RowNote>
          <ThemedText variant="muted">{skipWeekendsHint}</ThemedText>
        </RowNote>
      </>
    );
  }

  if (draft.unit === 'years') {
    return null;
  }

  return (
    <>
      <ChoiceRow
        label="On"
        valueText={toChoiceLabel(monthlyOnChoices, draft.monthlyOn)}
        choices={monthlyOnChoices}
        selectedValue={draft.monthlyOn}
        isDisabled={!canEdit}
        onChoose={onChooseMonthlyOn}
      />
      {draft.monthlyOn === 'day' && (
        <RowNote>
          <ThemedText variant="muted">{monthDayHint}</ThemedText>
        </RowNote>
      )}
    </>
  );
}

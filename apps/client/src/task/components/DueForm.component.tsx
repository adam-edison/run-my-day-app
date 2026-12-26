import { ChoiceRow } from '../../form/components/ChoiceRow.component';
import { SwitchRow } from '../../form/components/SwitchRow.component';
import type { DueFormProps } from '../due.domain';
import { ifMissedChoices, ifMissedExplanations } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';
import { DueDateFields } from './DueDateFields.component';
import { DueShortcuts } from './DueShortcuts.component';
import { RepeatEndsField } from './RepeatEndsField.component';

export function DueForm({
  draft,
  error,
  canEdit,
  optional,
  ifMissed,
  calendar,
  time,
  repeat,
  repeatEnds,
  dateRef,
  repeatRef,
  endsRef,
  onChangeDraft,
  onClearDraft,
  onSet,
}: DueFormProps) {
  const { onChooseShortcut, ...calendarProps } = calendar;

  return (
    <>
      <DueDateFields
        draft={draft}
        error={error}
        time={time}
        canEdit={canEdit}
        dateRef={dateRef}
        onChangeDraft={onChangeDraft}
        onClearDraft={onClearDraft}
        onSet={onSet}
      />
      <DueShortcuts today={calendar.today} canEdit={canEdit} onChooseShortcut={onChooseShortcut} />
      <DueCalendar
        {...calendarProps}
        draft={draft}
        canEdit={canEdit}
        isInPage
        onPressDate={onChangeDraft}
      />
      <SwitchRow
        label="Optional"
        info="never overdue"
        isOn={optional.isOptional}
        isDisabled={!canEdit}
        onChange={optional.onChangeOptional}
      />
      <ChoiceRow
        label="Repeat"
        valueText={repeat.valueText}
        buttonRef={repeatRef}
        choices={repeat.choices}
        selectedValue={repeat.preset}
        isDisabled={!canEdit}
        onChoose={repeat.onChoosePreset}
      />
      {ifMissed !== null && (
        <ChoiceRow
          label="If missed"
          info={ifMissedExplanations[ifMissed.ifMissed]}
          valueText={ifMissed.ifMissed === 'oweAll' ? 'Owe all' : 'Stay overdue'}
          choices={ifMissedChoices}
          selectedValue={ifMissed.ifMissed}
          isDisabled={!canEdit}
          onChoose={ifMissed.onChooseIfMissed}
        />
      )}
      {repeatEnds !== null && (
        <RepeatEndsField {...repeatEnds} buttonRef={endsRef} canEdit={canEdit} />
      )}
    </>
  );
}

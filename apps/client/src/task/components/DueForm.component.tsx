import { ChoiceRow } from '../../form/components/ChoiceRow.component';
import type { DueFormProps } from '../due.domain';
import { DueCalendar } from './DueCalendar.component';
import { DueDateFields } from './DueDateFields.component';
import { DueShortcuts } from './DueShortcuts.component';
import { DueTimeZoneRow } from './DueTimeZoneRow.component';
import { RepeatEndsField } from './RepeatEndsField.component';

export function DueForm({
  draft,
  error,
  canEdit,
  missed,
  calendar,
  time,
  timeZone,
  hereText,
  repeat,
  repeatEnds,
  dateRef,
  timeZoneRef,
  repeatRef,
  missedRef,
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
        hereText={hereText}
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
      {timeZone !== null && (
        <DueTimeZoneRow {...timeZone} buttonRef={timeZoneRef} canEdit={canEdit} />
      )}
      <ChoiceRow
        label="Repeat"
        valueText={repeat.valueText}
        buttonRef={repeatRef}
        choices={repeat.choices}
        selectedValue={repeat.preset}
        isDisabled={!canEdit}
        onChoose={repeat.onChoosePreset}
      />
      {missed !== null && (
        <ChoiceRow
          label={missed.label}
          valueText={missed.chosen.label}
          buttonRef={missedRef}
          choices={missed.choices}
          selectedValue={missed.chosen.value}
          isDisabled={!canEdit}
          onChoose={missed.onChooseMissed}
        />
      )}
      {repeatEnds !== null && (
        <RepeatEndsField {...repeatEnds} buttonRef={endsRef} canEdit={canEdit} />
      )}
    </>
  );
}

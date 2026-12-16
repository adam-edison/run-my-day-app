import { type CalendarStatus, isBlocksCalendarMissing } from '@run-my-day/core/calendar';

import { ChoiceField } from '../../form/components/ChoiceField.component';

export function BlocksCalendarField({
  status,
  choiceMessage,
  disabled,
  onChoose,
}: {
  status: Extract<CalendarStatus, { state: 'connected' }>;
  choiceMessage: string | null;
  disabled: boolean;
  onChoose: (calendarId: string) => void;
}) {
  const { blocksCalendar } = status;
  const isMissing = isBlocksCalendarMissing(status);
  const missingMessage = isMissing
    ? `Your blocks calendar "${blocksCalendar?.name ?? ''}" is no longer in your Google ` +
      'calendars. Choose another blocks calendar.'
    : null;
  const choices = status.calendars.map(({ id, name }) => ({ value: id, label: name }));
  const selectedValue = isMissing ? null : (blocksCalendar?.id ?? null);

  return (
    <ChoiceField
      label="Blocks calendar"
      description="Each event on this calendar starts a block."
      choices={choices}
      selectedValue={selectedValue}
      emptyLabel="Choose a calendar"
      isOneLine
      errorMessage={choiceMessage ?? missingMessage}
      disabled={disabled}
      onChoose={onChoose}
    />
  );
}

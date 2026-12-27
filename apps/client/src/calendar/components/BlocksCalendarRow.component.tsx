import { isBlocksCalendarMissing } from '@run-my-day/core/calendar';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';

import { SettingChoiceRow } from '../../form/components/SettingChoiceRow.component';
import type { BlocksCalendarRowProps } from '../calendar.domain';

export function BlocksCalendarRow({ status, isDisabled, onChoose }: BlocksCalendarRowProps) {
  const chosen = isBlocksCalendarMissing(status) ? null : status.blocksCalendar;
  const choices = status.calendars.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <SettingChoiceRow
      icon={RefreshCw}
      label="Blocks calendar"
      valueText={chosen?.name ?? 'Choose a calendar'}
      choices={choices}
      selectedValue={chosen?.id ?? null}
      isDisabled={isDisabled}
      onChoose={onChoose}
    />
  );
}

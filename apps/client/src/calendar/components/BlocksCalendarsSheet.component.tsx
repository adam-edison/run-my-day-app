import { listMissingBlocksCalendars } from '@run-my-day/core/calendar';
import { View } from 'react-native';

import { PageNotice } from '../../layout/components/PageNotice.component';
import { Sheet } from '../../layout/components/Sheet.component';
import type { BlocksCalendarsSheetProps } from '../calendar.domain';
import { toChoiceMessageText } from '../calendar.messages';
import { CalendarCheckRow } from './CalendarCheckRow.component';

export function BlocksCalendarsSheet({
  status,
  chosenIds,
  message,
  isDisabled,
  isOpen,
  onToggle,
  onClose,
}: BlocksCalendarsSheetProps) {
  const messageText = toChoiceMessageText(message);
  const missing = listMissingBlocksCalendars(status).map(calendar => ({
    ...calendar,
    note: 'No longer in Google',
  }));

  return (
    <Sheet title="Blocks calendars" isOpen={isOpen} onClose={onClose}>
      {messageText !== null && <PageNotice text={messageText} isAlert />}
      <View role="group" aria-label="Blocks calendars">
        {[...status.calendars, ...missing].map(calendar => (
          <CalendarCheckRow
            key={calendar.id}
            {...calendar}
            isChecked={chosenIds.includes(calendar.id)}
            isDisabled={isDisabled}
            onPress={() => onToggle(calendar.id)}
          />
        ))}
      </View>
    </Sheet>
  );
}

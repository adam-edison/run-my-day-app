import Calendar from 'lucide-react-native/icons/calendar';
import { Platform } from 'react-native';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { SettingActionRow } from '../../layout/components/SettingActionRow.component';
import type { ConnectionRowsProps } from '../calendar.domain';
import { connectElsewhereText, connectionTexts } from '../calendar.messages';
import { BlocksCalendarsRow } from './BlocksCalendarsRow.component';
import { CalendarLine } from './CalendarLine.component';
import { LastReadRow } from './LastReadRow.component';

export function ConnectionRows({
  status,
  blocksCalendarIds,
  message,
  isBusy,
  isChoosing,
  onToggleBlocksCalendar,
  onDisconnect,
}: ConnectionRowsProps) {
  return (
    <>
      <IconSettingRow
        icon={Calendar}
        label="Google Calendar"
        value={connectionTexts[status.state]}
      />
      {status.state === 'reconnectNeeded' && Platform.OS !== 'web' && (
        <CalendarLine text={connectElsewhereText} />
      )}
      {status.state === 'connected' && (
        <>
          <BlocksCalendarsRow
            status={status}
            chosenIds={blocksCalendarIds}
            message={message}
            isDisabled={isBusy && !isChoosing}
            onToggle={onToggleBlocksCalendar}
          />
          {status.blocksCalendars.map(({ id, name, lastReadAt }) => (
            <LastReadRow key={id} name={name} lastReadAt={lastReadAt} />
          ))}
        </>
      )}
      <SettingActionRow
        title="Disconnect Google Calendar"
        isDisabled={isBusy}
        onPress={onDisconnect}
      />
    </>
  );
}

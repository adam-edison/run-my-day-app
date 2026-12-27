import Calendar from 'lucide-react-native/icons/calendar';
import { Platform } from 'react-native';

import { IconSettingRow } from '../../layout/components/IconSettingRow.component';
import { SettingActionRow } from '../../layout/components/SettingActionRow.component';
import type { ConnectionRowsProps } from '../calendar.domain';
import { connectElsewhereText, connectionTexts } from '../calendar.messages';
import { BlocksCalendarRow } from './BlocksCalendarRow.component';
import { CalendarLine } from './CalendarLine.component';
import { LastReadRow } from './LastReadRow.component';

export function ConnectionRows({
  status,
  isBusy,
  onChooseBlocksCalendar,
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
        <BlocksCalendarRow status={status} isDisabled={isBusy} onChoose={onChooseBlocksCalendar} />
      )}
      {status.state === 'connected' && status.blocksCalendar !== null && (
        <LastReadRow lastReadAt={status.lastReadAt} />
      )}
      <SettingActionRow
        title="Disconnect Google Calendar"
        isDisabled={isBusy}
        onPress={onDisconnect}
      />
    </>
  );
}

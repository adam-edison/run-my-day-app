import Calendar from 'lucide-react-native/icons/calendar';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import { useValueOnReturn } from '../../navigation/hooks/use-value-on-return.hook';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { connectionTexts } from '../calendar.messages';

const calendarEvents: DeviceDataEvent[] = ['copyReplaced', 'calendarDisconnected'];

export function CalendarLink({ index }: SettingsGroupProps) {
  const { calendarApi } = useAppClients();
  const load = useCallback(
    (signal: AbortSignal) => calendarApi.findCalendarStatus(signal),
    [calendarApi]
  );
  const status = useValueOnReturn(load, calendarEvents);
  const hasProblem = status?.state === 'reconnectNeeded' || status?.state === 'clientRefused';

  return (
    <SettingsLink
      index={index}
      href="/settings/calendar"
      icon={Calendar}
      name="Calendar"
      value={status === null ? '' : connectionTexts[status.state]}
      hasProblem={hasProblem}
    />
  );
}

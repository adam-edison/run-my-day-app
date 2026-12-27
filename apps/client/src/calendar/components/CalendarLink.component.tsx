import Calendar from 'lucide-react-native/icons/calendar';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import { useValueOnReturn } from '../../navigation/hooks/use-value-on-return.hook';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';
import { connectionTexts } from '../calendar.messages';

export function CalendarLink({ index }: SettingsGroupProps) {
  const { calendarApi } = useAppClients();
  const load = useCallback(
    (signal: AbortSignal) => calendarApi.findCalendarStatus(signal),
    [calendarApi]
  );
  const status = useValueOnReturn(load);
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

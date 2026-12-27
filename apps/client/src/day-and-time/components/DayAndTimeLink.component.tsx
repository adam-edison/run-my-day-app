import { defaultDayStartsAt } from '@run-my-day/core/day-and-time';
import Timer from 'lucide-react-native/icons/timer';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';
import { SettingsLink } from '../../navigation/components/SettingsLink.component';
import { useValueOnReturn } from '../../navigation/hooks/use-value-on-return.hook';
import type { SettingsGroupProps } from '../../navigation/navigation.domain';

export function DayAndTimeLink({ index }: SettingsGroupProps) {
  const { dayAndTimeApi } = useAppClients();
  const load = useCallback(
    (signal: AbortSignal) => dayAndTimeApi.listDayAndTimeHistory(signal),
    [dayAndTimeApi]
  );
  const history = useValueOnReturn(load);
  const dayStartsAt = history?.at(-1)?.dayStartsAt ?? defaultDayStartsAt;

  return (
    <SettingsLink
      index={index}
      href="/settings/day-and-time"
      icon={Timer}
      name="Day and time"
      value={history === null ? '' : `Day starts at ${dayStartsAt}`}
    />
  );
}

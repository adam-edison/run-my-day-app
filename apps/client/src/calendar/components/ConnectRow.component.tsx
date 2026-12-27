import { Platform } from 'react-native';

import { SettingActionRow } from '../../layout/components/SettingActionRow.component';
import type { ConnectRowProps } from '../calendar.domain';
import { connectElsewhereText } from '../calendar.messages';
import { CalendarLine } from './CalendarLine.component';

export function ConnectRow({ isBusy, onConnect }: ConnectRowProps) {
  if (Platform.OS !== 'web') {
    return <CalendarLine text={connectElsewhereText} />;
  }

  return (
    <SettingActionRow
      title="Connect Google Calendar"
      isStrong
      isDisabled={isBusy}
      onPress={onConnect}
    />
  );
}

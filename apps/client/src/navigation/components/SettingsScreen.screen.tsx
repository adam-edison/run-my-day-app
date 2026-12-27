import { View } from 'react-native';

import { CalendarLink } from '../../calendar/components/CalendarLink.component';
import { DayAndTimeLink } from '../../day-and-time/components/DayAndTimeLink.component';
import { HealthMessage } from '../../health/components/HealthMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { MusicLibraryLink } from '../../music-library/components/MusicLibraryLink.component';
import { DisplayLink } from '../../theme/components/DisplayLink.component';

export function SettingsScreen() {
  useScreenTitleNote({ text: 'Account', place: 'above' });

  return (
    <>
      <View role="list" aria-label="Settings">
        <CalendarLink index={0} />
        <MusicLibraryLink index={1} />
        <DayAndTimeLink index={2} />
        <DisplayLink index={3} />
      </View>
      <HealthMessage />
    </>
  );
}

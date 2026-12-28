import { View } from 'react-native';

import { CalendarLink } from '../../calendar/components/CalendarLink.component';
import { DayAndTimeLink } from '../../day-and-time/components/DayAndTimeLink.component';
import { HealthMessage } from '../../health/components/HealthMessage.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { LabelsLink } from '../../label/components/LabelsLink.component';
import { MusicLibraryLink } from '../../music-library/components/MusicLibraryLink.component';
import { DisplayLink } from '../../theme/components/DisplayLink.component';

export function SettingsScreen() {
  useScreenTitleNote({ text: 'Account', place: 'above' });

  return (
    <>
      <View role="list" aria-label="Settings">
        <CalendarLink index={0} />
        <MusicLibraryLink index={1} />
        <LabelsLink index={2} kind="category" />
        <LabelsLink index={3} kind="tag" />
        <DayAndTimeLink index={4} />
        <DisplayLink index={5} />
      </View>
      <HealthMessage />
    </>
  );
}

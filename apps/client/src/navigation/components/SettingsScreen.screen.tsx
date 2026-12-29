import { View } from 'react-native';

import { AnnouncementsLink } from '../../announcement/components/AnnouncementsLink.component';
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
        <AnnouncementsLink index={2} />
        <LabelsLink index={3} kind="category" />
        <LabelsLink index={4} kind="tag" />
        <DayAndTimeLink index={5} />
        <DisplayLink index={6} />
      </View>
      <HealthMessage />
    </>
  );
}

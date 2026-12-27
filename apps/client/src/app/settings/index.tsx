import { CalendarSettings } from '../../calendar/components/CalendarSettings.component';
import { DayAndTimeScreen } from '../../day-and-time/components/DayAndTimeScreen.screen';
import { HealthMessage } from '../../health/components/HealthMessage.component';
import { MusicLibraryLink } from '../../music-library/components/MusicLibraryLink.component';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { DisplaySettings } from '../../theme/components/DisplaySettings.component';

export default function Settings() {
  return (
    <ScreenLayout title="Settings">
      <BackButton />
      <CalendarSettings />
      <MusicLibraryLink />
      <DayAndTimeScreen />
      <DisplaySettings />
      <HealthMessage />
    </ScreenLayout>
  );
}

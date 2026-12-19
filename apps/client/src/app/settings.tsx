import { DayAndTimeScreen } from '../day-and-time/components/DayAndTimeScreen.screen';
import { HealthMessage } from '../health/components/HealthMessage.component';
import { MusicFoldersScreen } from '../music-library/components/MusicFoldersScreen.screen';
import { BackButton } from '../navigation/components/BackButton.component';
import { ScreenLayout } from '../navigation/components/ScreenLayout.component';

export default function Settings() {
  return (
    <ScreenLayout title="Settings">
      <BackButton />
      <DayAndTimeScreen />
      <MusicFoldersScreen />
      <HealthMessage />
    </ScreenLayout>
  );
}

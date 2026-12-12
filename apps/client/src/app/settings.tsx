import { DayAndTimeScreen } from '../day-and-time/components/DayAndTimeScreen.screen';
import { ScreenLayout } from '../layout/components/ScreenLayout.component';
import { BackButton } from '../navigation/components/BackButton.component';

export default function Settings() {
  return (
    <ScreenLayout title="Settings">
      <BackButton />
      <DayAndTimeScreen />
    </ScreenLayout>
  );
}

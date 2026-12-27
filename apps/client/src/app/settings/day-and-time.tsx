import { DayAndTimeScreen } from '../../day-and-time/components/DayAndTimeScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function DayAndTime() {
  return (
    <ScreenLayout title="Day and time">
      <BackButton fallback="/settings" />
      <DayAndTimeScreen />
    </ScreenLayout>
  );
}

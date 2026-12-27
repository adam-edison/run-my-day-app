import { CalendarScreen } from '../../calendar/components/CalendarScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function CalendarPage() {
  return (
    <ScreenLayout title="Calendar">
      <BackButton fallback="/settings" />
      <CalendarScreen />
    </ScreenLayout>
  );
}

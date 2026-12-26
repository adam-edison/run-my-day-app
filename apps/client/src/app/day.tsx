import { WholeDayScreen } from '../day-timeline/components/WholeDayScreen.screen';
import { ScreenLayout } from '../navigation/components/ScreenLayout.component';

export default function WholeDayPage() {
  return (
    <ScreenLayout title="Today" isWide hasList>
      <WholeDayScreen />
    </ScreenLayout>
  );
}

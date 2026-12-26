import { HomeScreen } from '../day-timeline/components/HomeScreen.screen';
import { ScreenLayout } from '../navigation/components/ScreenLayout.component';

export default function Home() {
  return (
    <ScreenLayout title="Today" isWide hidesRunBar>
      <HomeScreen />
    </ScreenLayout>
  );
}

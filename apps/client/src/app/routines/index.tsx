import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { RoutinesScreen } from '../../routine/components/RoutinesScreen.screen';

export default function Routines() {
  return (
    <ScreenLayout title="Routines" isWide hasList>
      <RoutinesScreen />
    </ScreenLayout>
  );
}

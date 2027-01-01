import { ScreenLayout } from '../navigation/components/ScreenLayout.component';
import { PlanViewScreen } from '../plan-view/components/PlanViewScreen.screen';

export default function Schedule() {
  return (
    <ScreenLayout title="Schedule" isWide hasList>
      <PlanViewScreen />
    </ScreenLayout>
  );
}

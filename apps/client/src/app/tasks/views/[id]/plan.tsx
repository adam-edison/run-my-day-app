import { useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { TaskViewPlanScreen } from '../../../../task-view-plan/components/TaskViewPlanScreen.screen';

export default function TaskViewPlanPage() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Plan" isWide hasList>
      <TaskViewPlanScreen key={id} viewId={id} />
    </ScreenLayout>
  );
}

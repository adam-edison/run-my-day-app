import { useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { TasksScreen } from '../../task/components/TasksScreen.screen';

export default function Tasks() {
  const { view } = useLocalSearchParams<{ view?: string }>();

  return (
    <ScreenLayout title="Tasks" isWide hasList>
      <TasksScreen openedViewId={view ?? null} />
    </ScreenLayout>
  );
}

import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { TasksScreen } from '../../task/components/TasksScreen.screen';

export default function Tasks() {
  return (
    <ScreenLayout title="Tasks" isWide hasList>
      <TasksScreen />
    </ScreenLayout>
  );
}

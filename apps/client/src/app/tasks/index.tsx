import { HealthMessage } from '../../health/components/HealthMessage.component';
import { ScreenLayout } from '../../layout/components/ScreenLayout.component';
import { TasksScreen } from '../../task/components/TasksScreen.screen';

export default function Tasks() {
  return (
    <ScreenLayout title="Tasks" isAreaPage>
      <TasksScreen />
      <HealthMessage />
    </ScreenLayout>
  );
}

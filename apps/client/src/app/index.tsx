import { SignOutButton } from '../authentication/components/SignOutButton.component';
import { HealthMessage } from '../health/components/HealthMessage.component';
import { ScreenLayout } from '../layout/components/ScreenLayout.component';
import { TasksScreen } from '../task/components/TasksScreen.screen';

export default function Home() {
  return (
    <ScreenLayout title="Run My Day">
      <TasksScreen />
      <SignOutButton />
      <HealthMessage />
    </ScreenLayout>
  );
}

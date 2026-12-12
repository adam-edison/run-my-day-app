import { SignOutButton } from '../authentication/components/SignOutButton.component';
import { SettingsLink } from '../day-and-time/components/SettingsLink.component';
import { HealthMessage } from '../health/components/HealthMessage.component';
import { ScreenLayout } from '../layout/components/ScreenLayout.component';
import { TasksScreen } from '../task/components/TasksScreen.screen';

export default function Home() {
  return (
    <ScreenLayout title="Run My Day">
      <TasksScreen />
      <SettingsLink />
      <SignOutButton />
      <HealthMessage />
    </ScreenLayout>
  );
}

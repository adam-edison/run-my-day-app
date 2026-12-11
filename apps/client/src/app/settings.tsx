import { router } from 'expo-router';

import { DayAndTimeScreen } from '../day-and-time/components/DayAndTimeScreen.screen';
import { Button } from '../form/components/Button.component';
import { ScreenLayout } from '../layout/components/ScreenLayout.component';

export default function Settings() {
  return (
    <ScreenLayout title="Settings">
      <DayAndTimeScreen />
      <Button title="Back to tasks" onPress={returnToTaskList} />
    </ScreenLayout>
  );
}

function returnToTaskList() {
  router.dismissTo('/');
}

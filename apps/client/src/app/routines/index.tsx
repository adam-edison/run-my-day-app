import { router } from 'expo-router';

import { Button } from '../../form/components/Button.component';
import { ScreenLayout } from '../../layout/components/ScreenLayout.component';
import { RoutinesScreen } from '../../routine/components/RoutinesScreen.screen';

export default function Routines() {
  return (
    <ScreenLayout title="Routines">
      <RoutinesScreen />
      <Button title="Back to tasks" onPress={returnToTaskList} />
    </ScreenLayout>
  );
}

function returnToTaskList() {
  router.dismissTo('/');
}

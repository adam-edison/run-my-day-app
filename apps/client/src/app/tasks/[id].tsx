import { router, useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { TaskEditorScreen } from '../../task/components/TaskEditorScreen.screen';

export default function TaskEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit task">
      <TaskEditorScreen key={id} id={id} onDone={returnToPreviousScreen} />
    </ScreenLayout>
  );
}

function returnToPreviousScreen() {
  if (router.canGoBack()) {
    router.back();
    return;
  }

  router.replace('/tasks');
}

import { router, useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { TaskEditorScreen } from '../../task/components/TaskEditorScreen.screen';

export default function TaskEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit task">
      <TaskEditorScreen key={id} id={id} onDone={returnToTaskList} />
    </ScreenLayout>
  );
}

function returnToTaskList() {
  router.dismissTo('/tasks');
}

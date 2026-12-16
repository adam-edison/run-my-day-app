import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../navigation/go-back';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { TaskEditorScreen } from '../../task/components/TaskEditorScreen.screen';

export default function TaskEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit task">
      <TaskEditorScreen key={id} id={id} onDone={() => goBackOr('/tasks')} />
    </ScreenLayout>
  );
}

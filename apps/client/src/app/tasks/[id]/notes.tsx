import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../navigation/go-back';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { TaskNotesScreen } from '../../../task/components/TaskNotesScreen.screen';
import { useOpenTask } from '../../../task/task-editor.context';

export default function TaskNotes() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { editor } = useOpenTask();

  return (
    <ScreenLayout title="Notes and comments" parentName={editor.state.title}>
      <TaskNotesScreen onBack={() => goBackOr({ pathname: '/tasks/[id]', params: { id } })} />
    </ScreenLayout>
  );
}

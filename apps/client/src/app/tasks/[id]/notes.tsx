import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../navigation/go-back';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { TaskNotesScreen } from '../../../task/components/TaskNotesScreen.screen';

export default function TaskNotes() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Notes and comments">
      <TaskNotesScreen onBack={() => goBackOr({ pathname: '/tasks/[id]', params: { id } })} />
    </ScreenLayout>
  );
}

import { useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { TaskNotesScreen } from '../../../task/components/TaskNotesScreen.screen';

export default function TaskNotes() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Notes and comments">
      <TaskNotesScreen onBack={() => goBack({ pathname: '/tasks/[id]', params: { id } })} />
    </ScreenLayout>
  );
}

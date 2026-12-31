import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../navigation/go-back';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { TaskSettingsScreen } from '../../../task/components/TaskSettingsScreen.screen';

export default function TaskSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Task settings">
      <TaskSettingsScreen onBack={() => goBackOr({ pathname: '/tasks/[id]', params: { id } })} />
    </ScreenLayout>
  );
}

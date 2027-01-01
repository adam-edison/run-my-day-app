import { useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { TaskSettingsScreen } from '../../../task/components/TaskSettingsScreen.screen';

export default function TaskSettings() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Task settings">
      <TaskSettingsScreen onBack={() => goBack({ pathname: '/tasks/[id]', params: { id } })} />
    </ScreenLayout>
  );
}

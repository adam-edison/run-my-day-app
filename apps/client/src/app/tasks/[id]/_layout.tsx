import { Stack, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../navigation/hooks/use-go-back.hook';
import { TaskEditorProvider } from '../../../task/components/TaskEditorProvider.component';
import { useThemeColors } from '../../../theme/hooks/use-theme-colors.hook';

export default function TaskEditorLayout() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <TaskEditorProvider key={id} id={id} onDone={() => goBack('/tasks')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </TaskEditorProvider>
  );
}

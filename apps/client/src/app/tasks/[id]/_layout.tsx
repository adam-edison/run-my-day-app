import { Stack, useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../navigation/go-back';
import { TaskEditorProvider } from '../../../task/components/TaskEditorProvider.component';
import { useThemeColors } from '../../../theme/hooks/use-theme-colors.hook';

export default function TaskEditorLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <TaskEditorProvider key={id} id={id} onDone={() => goBackOr('/tasks')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </TaskEditorProvider>
  );
}

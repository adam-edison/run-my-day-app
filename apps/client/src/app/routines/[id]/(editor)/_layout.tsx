import { Stack, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { RoutineEditorProvider } from '../../../../routine/components/RoutineEditorProvider.component';
import { useThemeColors } from '../../../../theme/hooks/use-theme-colors.hook';

export default function RoutineEditorLayout() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <RoutineEditorProvider key={id} id={id} onDone={() => goBack('/routines')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </RoutineEditorProvider>
  );
}

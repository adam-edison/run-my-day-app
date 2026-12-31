import { Stack, useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { RoutineEditorProvider } from '../../../../routine/components/RoutineEditorProvider.component';
import { useThemeColors } from '../../../../theme/hooks/use-theme-colors.hook';

export default function RoutineEditorLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <RoutineEditorProvider key={id} id={id} onDone={() => goBackOr('/routines')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </RoutineEditorProvider>
  );
}

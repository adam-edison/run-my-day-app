import { Stack } from 'expo-router';

import { RunPagesProvider } from '../../../../routine-run/components/RunPagesProvider.component';
import { useThemeColors } from '../../../../theme/hooks/use-theme-colors.hook';

export default function RunLayout() {
  const colors = useThemeColors();

  return (
    <RunPagesProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </RunPagesProvider>
  );
}

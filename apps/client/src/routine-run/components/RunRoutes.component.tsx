import { Stack } from 'expo-router';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { RunPagesProvider } from './RunPagesProvider.component';

export function RunRoutes() {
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

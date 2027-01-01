import { Stack, useLocalSearchParams } from 'expo-router';

import { BlockEditorProvider } from '../../../../block/components/BlockEditorProvider.component';
import { goBackOr } from '../../../../navigation/go-back';
import { useThemeColors } from '../../../../theme/hooks/use-theme-colors.hook';

export default function BlockEditorLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <BlockEditorProvider key={id} id={id} onDone={() => goBackOr('/blocks')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </BlockEditorProvider>
  );
}

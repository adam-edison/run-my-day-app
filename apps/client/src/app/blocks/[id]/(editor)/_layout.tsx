import { Stack, useLocalSearchParams } from 'expo-router';

import { BlockEditorProvider } from '../../../../block/components/BlockEditorProvider.component';
import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { useThemeColors } from '../../../../theme/hooks/use-theme-colors.hook';

export default function BlockEditorLayout() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

  return (
    <BlockEditorProvider key={id} id={id} onDone={() => goBack('/blocks')}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </BlockEditorProvider>
  );
}

import { router, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { StepEditorScreen } from '../../../../task/components/StepEditorScreen.screen';

export default function StepEditor() {
  const goBack = useGoBack();
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="Step">
      <StepEditorScreen
        itemKey={step}
        onOpenSounds={() =>
          router.push({ pathname: '/tasks/[id]/steps/[step]/sounds', params: { id, step } })
        }
        onBack={() => goBack({ pathname: '/tasks/[id]', params: { id } })}
        onOpenTask={() => router.dismissTo({ pathname: '/tasks/[id]', params: { id } })}
        onOpenMusic={() =>
          router.push({ pathname: '/tasks/[id]/steps/[step]/music', params: { id, step } })
        }
      />
    </ScreenLayout>
  );
}

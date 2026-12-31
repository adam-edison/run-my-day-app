import { useLocalSearchParams, useRouter } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { StepEditorScreen } from '../../../../task/components/StepEditorScreen.screen';

export default function StepEditor() {
  const router = useRouter();
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="Step">
      <StepEditorScreen
        itemKey={step}
        onOpenSounds={() =>
          router.push({ pathname: '/tasks/[id]/steps/[step]/sounds', params: { id, step } })
        }
        onBack={() => goBackOr({ pathname: '/tasks/[id]', params: { id } })}
      />
    </ScreenLayout>
  );
}

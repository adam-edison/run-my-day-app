import { useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../../../navigation/components/ScreenLayout.component';
import { goBackOr } from '../../../../../navigation/go-back';
import { StepSoundsScreen } from '../../../../../task/components/StepSoundsScreen.screen';

export default function StepSounds() {
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="When it starts">
      <StepSoundsScreen
        stepKey={step}
        onBack={() => goBackOr({ pathname: '/tasks/[id]/steps/[step]', params: { id, step } })}
      />
    </ScreenLayout>
  );
}

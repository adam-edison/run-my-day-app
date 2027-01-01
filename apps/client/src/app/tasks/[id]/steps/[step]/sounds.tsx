import { useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../../../navigation/components/ScreenLayout.component';
import { useGoBack } from '../../../../../navigation/hooks/use-go-back.hook';
import { StepSoundsScreen } from '../../../../../task/components/StepSoundsScreen.screen';

export default function StepSounds() {
  const goBack = useGoBack();
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="When it starts">
      <StepSoundsScreen
        stepKey={step}
        onBack={() => goBack({ pathname: '/tasks/[id]/steps/[step]', params: { id, step } })}
      />
    </ScreenLayout>
  );
}

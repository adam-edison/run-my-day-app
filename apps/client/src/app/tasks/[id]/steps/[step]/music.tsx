import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../../navigation/go-back';
import { ScreenLayout } from '../../../../../navigation/components/ScreenLayout.component';
import { StepMusicChoiceScreen } from '../../../../../task/components/StepMusicChoiceScreen.screen';

export default function StepMusicChoice() {
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="Choose the music" hasList>
      <StepMusicChoiceScreen
        itemKey={step}
        onBack={() => goBackOr({ pathname: '/tasks/[id]/steps/[step]', params: { id, step } })}
      />
    </ScreenLayout>
  );
}

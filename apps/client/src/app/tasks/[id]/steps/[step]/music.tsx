import { useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../../../navigation/components/ScreenLayout.component';
import { StepMusicChoiceScreen } from '../../../../../task/components/StepMusicChoiceScreen.screen';

export default function StepMusicChoice() {
  const goBack = useGoBack();
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();

  return (
    <ScreenLayout title="Choose the music" hasList>
      <StepMusicChoiceScreen
        itemKey={step}
        onBack={() => goBack({ pathname: '/tasks/[id]/steps/[step]', params: { id, step } })}
      />
    </ScreenLayout>
  );
}

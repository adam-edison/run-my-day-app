import { useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineMusicChoiceScreen } from '../../../../routine/components/RoutineMusicChoiceScreen.screen';

export default function RoutineMusicChoice() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Choose the music" hasList>
      <RoutineMusicChoiceScreen
        onBack={() => goBack({ pathname: '/routines/[id]/music', params: { id } })}
      />
    </ScreenLayout>
  );
}

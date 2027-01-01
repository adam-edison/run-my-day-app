import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineMusicChoiceScreen } from '../../../../routine/components/RoutineMusicChoiceScreen.screen';

export default function RoutineMusicChoice() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Choose the music" hasList>
      <RoutineMusicChoiceScreen
        onBack={() => goBackOr({ pathname: '/routines/[id]/music', params: { id } })}
      />
    </ScreenLayout>
  );
}

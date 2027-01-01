import { router, useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineMusicScreen } from '../../../../routine/components/RoutineMusicScreen.screen';

export default function RoutineMusic() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Music">
      <RoutineMusicScreen
        onBack={() => goBack({ pathname: '/routines/[id]', params: { id } })}
        onOpenChoice={() =>
          router.push({ pathname: '/routines/[id]/music-choice', params: { id } })
        }
      />
    </ScreenLayout>
  );
}

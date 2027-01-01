import { router, useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineMusicScreen } from '../../../../routine/components/RoutineMusicScreen.screen';

export default function RoutineMusic() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Music">
      <RoutineMusicScreen
        onBack={() => goBackOr({ pathname: '/routines/[id]', params: { id } })}
        onOpenChoice={() =>
          router.push({ pathname: '/routines/[id]/music-choice', params: { id } })
        }
      />
    </ScreenLayout>
  );
}

import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../../navigation/go-back';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineSettingsScreen } from '../../../../routine/components/RoutineSettingsScreen.screen';

export default function RoutineSettings() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Routine settings">
      <RoutineSettingsScreen
        onBack={() => goBackOr({ pathname: '/routines/[id]', params: { id } })}
      />
    </ScreenLayout>
  );
}

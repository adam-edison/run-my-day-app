import { useLocalSearchParams } from 'expo-router';

import { useGoBack } from '../../../../navigation/hooks/use-go-back.hook';
import { ScreenLayout } from '../../../../navigation/components/ScreenLayout.component';
import { RoutineSettingsScreen } from '../../../../routine/components/RoutineSettingsScreen.screen';

export default function RoutineSettings() {
  const goBack = useGoBack();
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Routine settings">
      <RoutineSettingsScreen
        onBack={() => goBack({ pathname: '/routines/[id]', params: { id } })}
      />
    </ScreenLayout>
  );
}

import { useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../navigation/go-back';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { RoutineEditorScreen } from '../../routine/components/RoutineEditorScreen.screen';

export default function RoutineEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Edit routine">
      <RoutineEditorScreen key={id} id={id} onDone={() => goBackOr('/routines')} />
    </ScreenLayout>
  );
}

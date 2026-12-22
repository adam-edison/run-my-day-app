import { router, useLocalSearchParams } from 'expo-router';

import { goBackOr } from '../../../navigation/go-back';
import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { RoutineRunScreen } from '../../../routine-run/components/RoutineRunScreen.screen';

export default function RoutineRun() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Run routine" isWide hidesRunPill>
      <RoutineRunScreen
        key={id}
        id={id}
        onLeave={returnToRoutineList}
        onMinimize={returnToLastScreen}
      />
    </ScreenLayout>
  );
}

function returnToRoutineList() {
  router.dismissTo('/routines');
}

function returnToLastScreen() {
  goBackOr('/routines');
}

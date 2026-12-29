import { useLocalSearchParams } from 'expo-router';

import { RunStepsRoute } from '../../../../routine-run/components/RunStepsRoute.screen';

export default function RoutineRunSteps() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RunStepsRoute source={{ type: 'routine', id }} />;
}

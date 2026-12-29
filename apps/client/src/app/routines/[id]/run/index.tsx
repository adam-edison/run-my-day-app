import { useLocalSearchParams } from 'expo-router';

import { RunRoute } from '../../../../routine-run/components/RunRoute.screen';

export default function RoutineRun() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RunRoute source={{ type: 'routine', id }} />;
}

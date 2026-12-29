import { useLocalSearchParams } from 'expo-router';

import { RunRoute } from '../../../../../../routine-run/components/RunRoute.screen';

export default function StepRun() {
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();
  return <RunRoute source={{ type: 'step', id: step, taskId: id }} />;
}

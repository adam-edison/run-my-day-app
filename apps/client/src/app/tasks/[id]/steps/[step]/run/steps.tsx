import { useLocalSearchParams } from 'expo-router';

import { RunStepsRoute } from '../../../../../../routine-run/components/RunStepsRoute.screen';

export default function StepRunSteps() {
  const { id, step } = useLocalSearchParams<{ id: string; step: string }>();
  return <RunStepsRoute source={{ type: 'step', id: step, taskId: id }} />;
}

import { useLocalSearchParams } from 'expo-router';

import { RunStepsRoute } from '../../../../routine-run/components/RunStepsRoute.screen';

export default function BlockRunSteps() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RunStepsRoute source={{ type: 'block', id }} />;
}

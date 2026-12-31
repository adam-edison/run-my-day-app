import { useLocalSearchParams } from 'expo-router';

import { RunRoute } from '../../../../routine-run/components/RunRoute.screen';

export default function BlockRun() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RunRoute source={{ type: 'block', id }} />;
}

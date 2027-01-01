import { useLocalSearchParams } from 'expo-router';

import { ScreenLayout } from '../../../navigation/components/ScreenLayout.component';
import { OneBlockPlanScreen } from '../../../one-block-plan/components/OneBlockPlanScreen.screen';

export default function OneBlockPlanPage() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout title="Plan" isWide hasList>
      <OneBlockPlanScreen key={id} blockId={id} />
    </ScreenLayout>
  );
}

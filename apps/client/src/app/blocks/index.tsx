import { BlocksScreen } from '../../block/components/BlocksScreen.screen';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function Blocks() {
  return (
    <ScreenLayout title="Blocks" isWide hasList>
      <BlocksScreen />
    </ScreenLayout>
  );
}

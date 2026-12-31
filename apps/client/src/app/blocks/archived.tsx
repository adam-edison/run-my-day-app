import { ArchivedBlocksScreen } from '../../block/components/ArchivedBlocksScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function ArchivedBlocks() {
  return (
    <ScreenLayout title="Archived blocks" isWide hasList>
      <BackButton fallback="/blocks" />
      <ArchivedBlocksScreen />
    </ScreenLayout>
  );
}

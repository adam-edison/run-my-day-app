import { UnaddedFilesScreen } from '../../music-library/components/UnaddedFilesScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function FilesNotAdded() {
  return (
    <ScreenLayout title="Files not added" parentName="Settings › Music library">
      <BackButton fallback="/settings/music-library" />
      <UnaddedFilesScreen />
    </ScreenLayout>
  );
}

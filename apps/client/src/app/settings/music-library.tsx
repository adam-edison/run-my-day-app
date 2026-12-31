import { ClearLibraryMenu } from '../../music-library/components/ClearLibraryMenu.component';
import { MusicFoldersScreen } from '../../music-library/components/MusicFoldersScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function MusicLibrary() {
  return (
    <ScreenLayout title="Music library" hasList>
      <BackButton fallback="/settings" end={<ClearLibraryMenu />} />
      <MusicFoldersScreen />
    </ScreenLayout>
  );
}

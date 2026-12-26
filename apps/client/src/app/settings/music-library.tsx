import { MusicFoldersScreen } from '../../music-library/components/MusicFoldersScreen.screen';
import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';

export default function MusicLibrary() {
  return (
    <ScreenLayout title="Music library" parentName="Settings" hasList>
      <BackButton fallback="/settings" />
      <MusicFoldersScreen />
    </ScreenLayout>
  );
}

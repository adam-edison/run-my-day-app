import { BackButton } from '../../navigation/components/BackButton.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { ArchivedPlaylistsScreen } from '../../playlist/components/ArchivedPlaylistsScreen.screen';

export default function ArchivedPlaylists() {
  return (
    <ScreenLayout title="Archived playlists" isWide hasList>
      <BackButton fallback="/playlists" />
      <ArchivedPlaylistsScreen />
    </ScreenLayout>
  );
}

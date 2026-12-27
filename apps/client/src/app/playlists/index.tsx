import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { PlaylistsScreen } from '../../playlist/components/PlaylistsScreen.screen';

export default function Playlists() {
  return (
    <ScreenLayout title="Playlists" isWide hasList>
      <PlaylistsScreen />
    </ScreenLayout>
  );
}

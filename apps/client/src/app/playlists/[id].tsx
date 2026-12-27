import { useLocalSearchParams } from 'expo-router';

import { Breadcrumbs } from '../../navigation/components/Breadcrumbs.component';
import { ScreenLayout } from '../../navigation/components/ScreenLayout.component';
import { goBackOr } from '../../navigation/go-back';
import { playlistsRoot } from '../../navigation/trail';
import { PlaylistEditorScreen } from '../../playlist/components/PlaylistEditorScreen.screen';

export default function PlaylistEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return (
    <ScreenLayout
      title="Edit playlist"
      breadcrumbs={<Breadcrumbs root={playlistsRoot} trail={[]} />}
    >
      <PlaylistEditorScreen key={id} id={id} onDone={() => goBackOr('/playlists')} />
    </ScreenLayout>
  );
}

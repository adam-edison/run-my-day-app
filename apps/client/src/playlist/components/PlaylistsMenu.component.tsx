import { useRouter } from 'expo-router';
import Archive from 'lucide-react-native/icons/archive';

import { EditorMenu } from '../../form/components/EditorMenu.component';

export function PlaylistsMenu() {
  const router = useRouter();
  const archivedItem = {
    label: 'Archived playlists',
    icon: Archive,
    onPress: () => router.push('/playlists/archived'),
  };

  return <EditorMenu items={[archivedItem]} />;
}

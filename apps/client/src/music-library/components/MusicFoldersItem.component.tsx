import { useRouter } from 'expo-router';
import Folder from 'lucide-react-native/icons/folder';

import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import type { MusicFoldersItemProps } from '../music-library.domain';

export function MusicFoldersItem({ closeMenu }: MusicFoldersItemProps) {
  const router = useRouter();

  return (
    <MenuItem
      label="Music folders"
      leading={<MenuIcon icon={Folder} />}
      onPress={() => {
        closeMenu();
        router.push('/settings/music-library');
      }}
    />
  );
}

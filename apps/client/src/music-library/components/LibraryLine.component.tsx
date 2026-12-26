import { useRouter } from 'expo-router';
import Folder from 'lucide-react-native/icons/folder';
import { View } from 'react-native';

import { MenuIcon } from '../../layout/components/MenuIcon.component';
import { MenuItem } from '../../layout/components/MenuItem.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import { QueryMenu } from '../../list-query/components/QueryMenu.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import { toFoundCountText, toTotalText } from '../library.messages';
import type { LibraryLineProps } from '../music-library.domain';

export function LibraryLine({
  foundCount,
  trackCount,
  search,
  onSearch,
  ...menuProps
}: LibraryLineProps) {
  const styles = useStyles();
  const router = useRouter();

  return (
    <>
      <PageSearchLine
        label="Search tracks"
        search={search}
        trailing={
          <QueryMenu
            {...menuProps}
            renderOtherItems={closeMenu => (
              <MenuItem
                label="Music folders"
                leading={<MenuIcon icon={Folder} />}
                onPress={() => {
                  closeMenu();
                  router.push('/settings/music-library');
                }}
              />
            )}
          />
        }
        onSearch={onSearch}
      >
        <View style={styles.title}>
          <ThemedText style={styles.name}>Tracks</ThemedText>
          <ThemedText variant="muted" style={styles.count}>
            {toTotalText(foundCount)}
          </ThemedText>
        </View>
      </PageSearchLine>
      <ThemedText aria-live="polite" style={styles.spokenCount}>
        {search === '' ? '' : toFoundCountText(foundCount, trackCount)}
      </ThemedText>
    </>
  );
}

const useStyles = themedStyles(() => ({
  title: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontFamily: fontFamily.semibold, fontSize: 15.5 },
  count: { fontFamily: fontFamily.medium, fontSize: 12.5 },
  spokenCount: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
}));

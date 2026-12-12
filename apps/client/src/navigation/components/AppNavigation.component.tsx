import { View } from 'react-native';

import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { useCurrentPlace } from '../hooks/use-current-place.hook';
import type { AppNavigationProps } from '../navigation.domain';
import { BottomBar } from './BottomBar.component';
import { Sidebar } from './Sidebar.component';

export function AppNavigation({ isShown, children }: AppNavigationProps) {
  const styles = useStyles();
  const { area: currentArea } = useCurrentPlace();
  const isPhone = useScreenSizeName() === 'phone';
  const isSidebarShown = isShown && !isPhone;
  const isBottomBarShown = isShown && isPhone;

  return (
    <View style={[styles.frame, !isPhone && styles.row]}>
      {isSidebarShown && <Sidebar currentArea={currentArea} />}
      <View style={styles.content}>{children}</View>
      {isBottomBarShown && <BottomBar currentArea={currentArea} />}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  frame: { flex: 1, backgroundColor: colors.background },
  row: { flexDirection: 'row' },
  content: { flex: 1 },
}));

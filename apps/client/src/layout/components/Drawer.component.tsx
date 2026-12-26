import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { DrawerProps } from '../layout.domain';
import { EdgePanel } from './EdgePanel.component';

export function Drawer(props: DrawerProps) {
  const { top, bottom } = useSafeAreaInsets();

  return (
    <EdgePanel
      {...props}
      shape="drawer"
      scrimStyle={styles.scrim}
      style={[styles.drawer, { paddingTop: top, paddingBottom: bottom }]}
    />
  );
}

const styles = StyleSheet.create({
  scrim: { flexDirection: 'row' },
  drawer: { width: 290 },
});

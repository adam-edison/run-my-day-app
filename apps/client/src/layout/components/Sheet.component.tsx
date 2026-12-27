import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SheetProps } from '../layout.domain';
import { EdgePanel } from './EdgePanel.component';

export function Sheet({ isTall = false, ...props }: SheetProps) {
  const { bottom } = useSafeAreaInsets();

  return (
    <EdgePanel
      {...props}
      shape="sheet"
      scrimStyle={styles.scrim}
      style={[styles.sheet, isTall && styles.tallSheet, { paddingBottom: bottom }]}
    />
  );
}

const styles = StyleSheet.create({
  scrim: { justifyContent: 'flex-end' },
  sheet: { maxHeight: '82%' },
  tallSheet: { height: '78%' },
});

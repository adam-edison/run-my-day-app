import { StyleSheet, View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { spacing } from '../../theme/theme.domain';
import { TracksPerPageMenu } from './TracksPerPageMenu.component';

export function TracksPerPageSetting() {
  return (
    <View style={styles.row}>
      <ThemedText variant="label">Tracks per page</ThemedText>
      <TracksPerPageMenu />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});

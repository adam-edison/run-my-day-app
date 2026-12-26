import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { type HistoryDayHeaderProps, historyDayHeaderHeight } from '../history.domain';

export function HistoryDayHeader({ label }: HistoryDayHeaderProps) {
  const styles = useStyles();

  return (
    <View style={styles.header}>
      <ThemedText role="heading" aria-level={2} variant="muted" style={styles.label}>
        {label}
      </ThemedText>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  header: {
    height: historyDayHeaderHeight,
    paddingTop: 9,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  label: { fontFamily: fontFamily.semibold, fontSize: fontSize.caption, lineHeight: 17 },
}));

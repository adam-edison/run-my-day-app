import { Text, View } from 'react-native';

import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { rowTitleHeight, type RowTitleProps } from '../step-list-row.domain';

export function RowTitle({ label, placeholder, value, isStrong = false }: RowTitleProps) {
  const styles = useStyles();
  const isEmpty = value.trim() === '';

  return (
    <View pointerEvents="none" style={styles.box}>
      <Text
        aria-label={label}
        numberOfLines={1}
        style={[styles.title, isStrong && styles.strongTitle, isEmpty && styles.emptyTitle]}
      >
        {isEmpty ? placeholder : value}
      </Text>
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  box: { flexShrink: 1, minWidth: 48 },
  title: {
    height: rowTitleHeight,
    paddingHorizontal: 3,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.button,
    lineHeight: rowTitleHeight,
  },
  strongTitle: { fontFamily: fontFamily.semibold },
  emptyTitle: { color: colors.mutedForeground },
}));

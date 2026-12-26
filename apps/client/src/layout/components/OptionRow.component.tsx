import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { cardPadding, type OptionRowProps } from '../layout.domain';

export function OptionRow({ label, info = '', isTall = false, children }: OptionRowProps) {
  const styles = useStyles();

  return (
    <View style={[styles.row, isTall && styles.tallRow]}>
      {label !== '' && <ThemedText style={styles.label}>{label}</ThemedText>}
      <ThemedText variant="muted" numberOfLines={1} style={styles.info}>
        {info}
      </ThemedText>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 40,
    paddingLeft: cardPadding,
    paddingRight: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  tallRow: { minHeight: 52 },
  label: { fontFamily: fontFamily.medium, fontSize: fontSize.button },
  info: { flex: 1, minWidth: 0, fontSize: fontSize.caption },
}));

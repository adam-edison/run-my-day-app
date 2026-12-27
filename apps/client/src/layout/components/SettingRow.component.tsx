import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import { cardPadding } from '../layout.domain';
import type { SettingRowProps } from '../setting-row.domain';

export function SettingRow({ label, note, children }: SettingRowProps) {
  const styles = useStyles();

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <ThemedText style={styles.label}>{label}</ThemedText>
        {note !== undefined && (
          <ThemedText variant="muted" style={styles.note}>
            {note}
          </ThemedText>
        )}
      </View>
      {children}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    paddingVertical: 6,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  text: { flex: 1, minWidth: 0 },
  label: { fontSize: 15, lineHeight: 20 },
  note: { marginTop: 1, fontSize: fontSize.caption, lineHeight: 18 },
}));

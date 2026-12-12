import Delete from 'lucide-react-native/icons/delete';
import { Pressable, Text, TextInput, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DurationKeypadProps } from '../step-done.domain';

const KEY_ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['0']];

export function DurationKeypad({
  label,
  display,
  placeholder,
  deleteLabel = 'Delete the last digit',
  hasDigits,
  onTypeDigit,
  onDeleteDigit,
  onChoose,
}: DurationKeypadProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <>
      <View style={styles.display}>
        <TextInput
          aria-label={label}
          value={display}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          autoFocus
          showSoftInputOnFocus={false}
          caretHidden
          style={styles.time}
          onKeyPress={({ nativeEvent }) => {
            if (/^\d$/.test(nativeEvent.key)) {
              onTypeDigit(nativeEvent.key);
            } else if (nativeEvent.key === 'Backspace') {
              onDeleteDigit();
            } else if (nativeEvent.key === 'Enter') {
              onChoose();
            }
          }}
        />
        <IconButton
          label={deleteLabel}
          icon={Delete}
          disabled={!hasDigits}
          onPress={onDeleteDigit}
        />
      </View>
      <View style={styles.keypad}>
        {KEY_ROWS.map(row => (
          <View key={row.join('')} style={styles.keyRow}>
            {row.map(digit => (
              <Pressable
                key={digit}
                role="button"
                aria-label={digit}
                style={styles.key}
                onPress={() => onTypeDigit(digit)}
              >
                <Text style={styles.keyText}>{digit}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  display: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  time: {
    flex: 1,
    minWidth: 0,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.sectionTitle,
    textAlign: 'center',
  },
  keypad: { gap: spacing.sm },
  keyRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.sm },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    height: 48,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  keyText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.button },
}));

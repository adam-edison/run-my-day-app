import Delete from 'lucide-react-native/icons/delete';
import { type BlurEvent, Pressable, Text, TextInput, View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DigitKeypadProps } from '../step-dialog.domain';

const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', ' '],
];

export function DigitKeypad({
  label,
  display,
  placeholder,
  deleteLabel = 'Delete the last digit',
  hasDigits,
  onTypeDigit,
  onDeleteDigit,
  onChoose,
  inputRef,
}: DigitKeypadProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <>
      <View style={styles.display}>
        <TextInput
          ref={inputRef}
          aria-label={label}
          value={display}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          autoFocus
          showSoftInputOnFocus={false}
          caretHidden
          onBlur={event => {
            if (isFocusMovingToThePage(event)) {
              inputRef.current?.focus();
            }
          }}
          style={styles.time}
          onKeyPress={event => {
            const { key } = event.nativeEvent;
            if (/^\d$/.test(key)) {
              onTypeDigit(key);
            } else if (key === 'Backspace') {
              onDeleteDigit();
            } else if (key === 'Enter') {
              event.preventDefault();
              onChoose();
            }
          }}
        />
        <IconButton
          label={deleteLabel}
          icon={Delete}
          isInBar
          disabled={!hasDigits}
          onPress={() => {
            onDeleteDigit();
            inputRef.current?.focus();
          }}
        />
      </View>
      <View style={styles.keypad}>
        {KEY_ROWS.map(row => (
          <View key={row.join('')} style={styles.keyRow}>
            {row.map(digit =>
              digit.trim() === '' ? (
                <View key={digit} style={styles.gap} />
              ) : (
                <Pressable
                  key={digit}
                  role="button"
                  aria-label={digit}
                  style={styles.key}
                  onPress={() => {
                    onTypeDigit(digit);
                    inputRef.current?.focus();
                  }}
                >
                  <Text style={styles.keyText}>{digit}</Text>
                </Pressable>
              )
            )}
          </View>
        ))}
      </View>
    </>
  );
}

function isFocusMovingToThePage(event: BlurEvent): boolean {
  const { relatedTarget } = event.nativeEvent as { relatedTarget?: EventTarget | null };
  return relatedTarget === null;
}

const useStyles = themedStyles(colors => ({
  display: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  time: {
    flex: 1,
    minWidth: 0,
    paddingLeft: 42,
    color: colors.foreground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.typedTime,
    textAlign: 'center',
  },
  keypad: { gap: 6 },
  keyRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  key: {
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
    flexBasis: 0,
    height: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
  },
  gap: { flex: 1 },
  keyText: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: 20 },
}));

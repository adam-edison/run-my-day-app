import Delete from 'lucide-react-native/icons/delete';
import { type RefObject, useRef } from 'react';
import {
  type BlurEvent,
  Pressable,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import type { DurationKeypadProps } from '../step.domain';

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
  const inputRef = useRef<TextInputInstance>(null);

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
          disabled={!hasDigits}
          onPress={() => pressKeepingFocus(onDeleteDigit, inputRef)}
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
                onPress={() => pressKeepingFocus(() => onTypeDigit(digit), inputRef)}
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

function pressKeepingFocus(
  action: () => void,
  inputRef: RefObject<TextInputInstance | null>
): void {
  action();
  inputRef.current?.focus();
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

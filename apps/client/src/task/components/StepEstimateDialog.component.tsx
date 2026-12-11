import Delete from 'lucide-react-native/icons/delete';
import { Pressable, Text, TextInput, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { IconButton } from '../../form/components/IconButton.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius, spacing } from '../../theme/theme.domain';
import { useDurationEntry } from '../hooks/use-duration-entry.hook';
import type { StepEstimateDialogProps } from '../task.domain';

const KEY_ROWS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['0']];

export function StepEstimateDialog({ onChoose, onClose }: StepEstimateDialogProps) {
  const styles = useStyles();
  const { display, hasDigits, error, typeDigit, deleteDigit, choose } = useDurationEntry(onChoose);

  return (
    <Dialog title="Step length" isOpen onClose={onClose}>
      <View style={styles.display}>
        <TextInput
          aria-label="Length"
          value={display}
          autoFocus
          showSoftInputOnFocus={false}
          caretHidden
          style={styles.time}
          onKeyPress={({ nativeEvent }) => {
            if (/^\d$/.test(nativeEvent.key)) {
              typeDigit(nativeEvent.key);
            } else if (nativeEvent.key === 'Backspace') {
              deleteDigit();
            } else if (nativeEvent.key === 'Enter') {
              choose();
            }
          }}
        />
        <IconButton
          label="Delete the last digit"
          icon={Delete}
          disabled={!hasDigits}
          onPress={deleteDigit}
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
                onPress={() => typeDigit(digit)}
              >
                <Text style={styles.keyText}>{digit}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
      <FormErrorMessage message={error} />
      <Button title="OK" variant="primary" onPress={choose} />
      <Button title="Cancel" onPress={onClose} />
    </Dialog>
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

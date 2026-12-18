import { Switch, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { spacing } from '../../theme/theme.domain';
import type { StepSettingsDialogProps } from '../step.domain';

const WAIT_FOR_DONE = 'Wait for done';

export function StepSettingsDialog({
  name,
  waitForDone,
  onChangeWaitForDone,
  onClose,
}: StepSettingsDialogProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Dialog title={name} isOpen onClose={onClose}>
      <View style={styles.row}>
        <ThemedText variant="label" style={styles.label}>
          {WAIT_FOR_DONE}
        </ThemedText>
        <Switch
          aria-label={WAIT_FOR_DONE}
          value={waitForDone}
          trackColor={{ false: colors.input, true: colors.primary }}
          thumbColor={colors.card}
          onValueChange={onChangeWaitForDone}
        />
      </View>
      <Button title="Close" onPress={onClose} />
    </Dialog>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  label: { flex: 1 },
}));

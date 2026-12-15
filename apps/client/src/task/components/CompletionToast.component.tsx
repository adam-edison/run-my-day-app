import X from 'lucide-react-native/icons/x';
import { Text, View } from 'react-native';

import { Button } from '../../form/components/Button.component';
import { IconButton } from '../../form/components/IconButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, spacing } from '../../theme/theme.domain';
import type { CompletionToastProps } from '../completion.domain';

export function CompletionToast({ nextDueText, canUndo, onUndo, onClose }: CompletionToastProps) {
  const styles = useStyles();

  return (
    <View role="status" aria-live="polite">
      {nextDueText !== null && (
        <View style={styles.toast}>
          <Text style={styles.text}>{`Completed. Next due ${nextDueText}.`}</Text>
          <Button
            title="Undo"
            aria-label="Undo the completion"
            disabled={!canUndo}
            onPress={onUndo}
          />
          <IconButton label="Close" icon={X} onPress={onClose} />
        </View>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  text: {
    flexShrink: 1,
    flexGrow: 1,
    color: colors.foreground,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.body,
  },
}));

import X from 'lucide-react-native/icons/x';
import { Pressable, Text } from 'react-native';

import { Toast } from '../../layout/components/Toast.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { UndoToastProps } from '../completion.domain';

export function UndoToast({
  message,
  undoLabel,
  hasUndo,
  canUndo,
  onUndo,
  onClose,
}: UndoToastProps) {
  const styles = useStyles();
  const colors = useThemeColors();

  return (
    <Toast message={message}>
      {hasUndo && (
        <Pressable
          role="button"
          aria-label={undoLabel}
          disabled={!canUndo}
          style={[styles.button, !canUndo && styles.disabled]}
          onPress={onUndo}
        >
          <Text style={styles.action}>Undo</Text>
        </Pressable>
      )}
      <Pressable role="button" aria-label="Close" style={styles.button} onPress={onClose}>
        <X size={17} color={colors.onToast} strokeWidth={iconStrokeWidth} aria-hidden />
      </Pressable>
    </Toast>
  );
}

const useStyles = themedStyles(colors => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 42,
    height: 42,
    paddingHorizontal: 10,
  },
  disabled: { opacity: 0.42 },
  action: { color: colors.toastAction, fontFamily: fontFamily.semibold, fontSize: 14 },
}));

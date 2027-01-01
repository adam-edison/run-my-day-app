import { Pressable, Text } from 'react-native';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { UndoToastProps } from '../step-split.domain';

export function UndoToast({ message, undoLabel, canUndo, onUndo, onClose }: UndoToastProps) {
  const styles = useStyles();

  return (
    <ClosableToast message={message} onClose={onClose}>
      <Pressable
        role="button"
        aria-label={undoLabel}
        disabled={!canUndo}
        style={[styles.button, !canUndo && styles.disabled]}
        onPress={onUndo}
      >
        <Text style={styles.action}>Undo</Text>
      </Pressable>
    </ClosableToast>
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

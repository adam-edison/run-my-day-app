import { Pressable, Text } from 'react-native';

import { ClosableToast } from '../../layout/components/ClosableToast.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily } from '../../theme/theme.domain';
import type { CompletionToastProps } from '../completion.domain';

export function CompletionToast({ nextDueText, canUndo, onUndo, onClose }: CompletionToastProps) {
  const styles = useStyles();

  return (
    <ClosableToast
      message={nextDueText === null ? null : `Completed. Next due ${nextDueText}.`}
      onClose={onClose}
    >
      <Pressable
        role="button"
        aria-label="Undo the completion"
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

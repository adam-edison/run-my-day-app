import { Pressable } from 'react-native';

import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { HeaderSaveStatusProps } from '../navigation.domain';

export function HeaderSaveStatus({ status, savedText, onShowReason }: HeaderSaveStatusProps) {
  const styles = useStyles();
  const statusText = useSaveStatusText(status);
  const isStopped = status === 'invalid' || status === 'refused';
  const isProblem = isStopped || status === 'retrying';

  const text = (
    <ThemedText
      variant="muted"
      aria-live="polite"
      numberOfLines={1}
      style={[styles.text, isProblem && styles.problem]}
    >
      {status === 'saved' && savedText !== null ? savedText : statusText}
    </ThemedText>
  );

  if (!isStopped || onShowReason === null) {
    return text;
  }

  return (
    <Pressable
      role="button"
      hitSlop={{ top: 4, bottom: 10 }}
      style={styles.button}
      onPress={onShowReason}
    >
      {text}
    </Pressable>
  );
}

const useStyles = themedStyles(colors => ({
  text: { fontSize: 13, lineHeight: 16 },
  button: { alignSelf: 'flex-start', maxWidth: '100%' },
  problem: { color: colors.destructive },
}));

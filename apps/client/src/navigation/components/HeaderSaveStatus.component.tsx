import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { HeaderSaveStatusProps } from '../navigation.domain';

export function HeaderSaveStatus({ status, savedText }: HeaderSaveStatusProps) {
  const styles = useStyles();
  const statusText = useSaveStatusText(status);
  const isProblem = status === 'invalid' || status === 'retrying' || status === 'refused';

  return (
    <ThemedText
      variant="muted"
      aria-live="polite"
      numberOfLines={1}
      style={[styles.text, isProblem && styles.problem]}
    >
      {status === 'saved' && savedText !== null ? savedText : statusText}
    </ThemedText>
  );
}

const useStyles = themedStyles(colors => ({
  text: { fontSize: 13, lineHeight: 16 },
  problem: { color: colors.destructive },
}));

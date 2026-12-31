import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { AddedMessageProps } from '../quick-add.domain';

export function AddedMessage({ name, look = 'plain' }: AddedMessageProps) {
  const styles = useStyles();

  if (name === null) {
    return null;
  }

  return (
    <ThemedText
      role="status"
      aria-live="polite"
      variant="muted"
      style={[styles.message, styles[look]]}
    >
      {`Added "${name}".`}
    </ThemedText>
  );
}

const useStyles = themedStyles(() => ({
  message: { fontSize: 14, lineHeight: 19 },
  plain: {},
  belowTitle: { paddingVertical: 9, paddingHorizontal: 16 },
  belowValues: { paddingBottom: 9, paddingHorizontal: 16 },
}));

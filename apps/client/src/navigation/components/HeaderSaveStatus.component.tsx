import { useSaveStatusText } from '../../form/hooks/use-save-status-text.hook';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { HeaderSaveStatusProps } from '../navigation.domain';

export function HeaderSaveStatus({ status }: HeaderSaveStatusProps) {
  const text = useSaveStatusText(status);

  return (
    <ThemedText
      variant="muted"
      aria-live="polite"
      numberOfLines={1}
      style={{ fontSize: 13, lineHeight: 16 }}
    >
      {text}
    </ThemedText>
  );
}

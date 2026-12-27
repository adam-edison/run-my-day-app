import { ThemedText } from '../../theme/components/ThemedText.component';
import type { SaveStatusProps } from '../save-status.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function SaveStatus({ isSaving, savingMessage, saveError }: SaveStatusProps) {
  return (
    <>
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          {savingMessage}
        </ThemedText>
      )}
      <FormErrorMessage message={saveError} />
    </>
  );
}

import { ThemedText } from '../../theme/components/ThemedText.component';
import type { SaveStatusProps } from '../save-status.domain';
import { Button } from './Button.component';
import { FormErrorMessage } from './FormErrorMessage.component';

export function SaveStatus({
  isSaving,
  savingMessage,
  saveError,
  unconfirmedSave,
}: SaveStatusProps) {
  return (
    <>
      {isSaving && (
        <ThemedText aria-live="polite" variant="muted">
          {savingMessage}
        </ThemedText>
      )}
      <FormErrorMessage message={saveError} />
      {unconfirmedSave !== null && (
        <>
          <FormErrorMessage message={unconfirmedSave.message} />
          <Button title={unconfirmedSave.actionTitle} onPress={unconfirmedSave.onAction} />
        </>
      )}
    </>
  );
}

import { ThemedText } from '../../theme/components/ThemedText.component';
import type { SaveControlsProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';
import { SubmitButton } from './SubmitButton.component';

export function SaveControls({
  hasChanges,
  errorMessage,
  canEdit,
  isSaving,
  onSave,
}: SaveControlsProps) {
  return (
    <>
      <SubmitButton
        title="Save"
        busyTitle="Saving…"
        isBusy={isSaving}
        disabled={!canEdit}
        onPress={onSave}
      />
      {hasChanges && (
        <ThemedText variant="muted" aria-live="polite">
          Unsaved changes
        </ThemedText>
      )}
      <FormErrorMessage message={errorMessage} />
    </>
  );
}

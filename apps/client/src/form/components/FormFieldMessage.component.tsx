import { ThemedText } from '../../theme/components/ThemedText.component';
import type { FormFieldMessageProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormFieldMessage({ hint, errorMessage, nativeID }: FormFieldMessageProps) {
  if (errorMessage !== null) {
    return <FormErrorMessage message={errorMessage} nativeID={nativeID} />;
  }

  return (
    <ThemedText nativeID={nativeID} variant="muted">
      {hint}
    </ThemedText>
  );
}

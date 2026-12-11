import { ThemedText } from '../../theme/components/ThemedText.component';
import type { FormErrorMessageProps } from '../form.domain';

export function FormErrorMessage({ message, nativeID }: FormErrorMessageProps) {
  if (message === null || message === '') {
    return null;
  }

  return (
    <ThemedText nativeID={nativeID} role="alert" variant="error">
      {message}
    </ThemedText>
  );
}

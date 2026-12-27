import { StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { fontSize } from '../../theme/theme.domain';
import type { FormFieldMessageProps } from '../form.domain';
import { FormErrorMessage } from './FormErrorMessage.component';

export function FormFieldMessage({ hint, errorMessage, nativeID }: FormFieldMessageProps) {
  if (errorMessage !== null) {
    return <FormErrorMessage message={errorMessage} nativeID={nativeID} />;
  }

  return (
    <ThemedText nativeID={nativeID} variant="muted" style={styles.hint}>
      {hint}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.caption, lineHeight: 17 },
});

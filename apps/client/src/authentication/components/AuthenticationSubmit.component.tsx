import { StyleSheet, View } from 'react-native';

import { SubmitButton } from '../../form/components/SubmitButton.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { AuthenticationSubmitProps } from '../authentication.domain';

export function AuthenticationSubmit({ errorMessage, ...buttonProps }: AuthenticationSubmitProps) {
  return (
    <>
      {errorMessage !== '' && (
        <ThemedText role="alert" variant="error" style={styles.error}>
          {errorMessage}
        </ThemedText>
      )}
      <View style={styles.button}>
        <SubmitButton {...buttonProps} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  error: { marginTop: -3, fontSize: 13.5, lineHeight: 18 },
  button: { marginTop: 6 },
});

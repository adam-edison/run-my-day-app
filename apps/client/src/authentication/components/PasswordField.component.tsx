import { FormField } from '../../form/components/FormField.component';
import type { PasswordFieldProps } from '../authentication.domain';

export function PasswordField({ value, autoComplete, onChangeText, onSubmit }: PasswordFieldProps) {
  return (
    <FormField
      label="Password"
      value={value}
      onChangeText={onChangeText}
      autoCapitalize="none"
      autoComplete={autoComplete}
      secureTextEntry
      onSubmitEditing={onSubmit}
    />
  );
}

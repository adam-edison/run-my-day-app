import { FormField } from '../form/FormField';

interface PasswordFieldProps {
  value: string;
  autoComplete: 'current-password' | 'new-password';
  onChangeText: (password: string) => void;
  onSubmit: () => void;
}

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

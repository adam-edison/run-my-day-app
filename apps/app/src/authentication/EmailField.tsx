import { FormField } from '../form/FormField';

interface EmailFieldProps {
  value: string;
  onChangeText: (email: string) => void;
}

export function EmailField({ value, onChangeText }: EmailFieldProps) {
  return (
    <FormField
      label="Email"
      value={value}
      onChangeText={onChangeText}
      autoCapitalize="none"
      autoComplete="email"
      keyboardType="email-address"
    />
  );
}

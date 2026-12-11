import { FormField } from '../../form/components/FormField.component';
import type { EmailFieldProps } from '../authentication.domain';

export function EmailField({ value, onChangeText }: EmailFieldProps) {
  return (
    <FormField
      label="Email"
      value={value}
      placeholder="you@example.com"
      onChangeText={onChangeText}
      autoCapitalize="none"
      autoComplete="email"
      keyboardType="email-address"
    />
  );
}

import { Platform } from 'react-native';

import type { FieldDescriptionInput } from './form.domain';

export function describeField({ hint, errorMessage, id, isRequired }: FieldDescriptionInput) {
  const message = errorMessage ?? hint ?? null;

  if (Platform.OS === 'web') {
    const described = message === null ? {} : { 'aria-describedby': id };
    const invalid = errorMessage === null ? {} : { 'aria-invalid': true };
    return { 'aria-required': isRequired, ...described, ...invalid };
  }

  if (message === null) {
    return {};
  }

  return { accessibilityHint: message };
}

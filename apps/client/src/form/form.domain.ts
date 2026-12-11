import type { TextInputProps } from 'react-native';

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export interface FormFieldProps extends TextInputProps {
  label: string;
  errorMessage?: string | null;
}

export interface ButtonProps {
  title: string;
  disabled?: boolean;
  'aria-busy'?: boolean;
  onPress: () => void;
}

export interface SubmitButtonProps {
  title: string;
  busyTitle: string;
  isBusy: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function findEmptyLabels(fields: Record<string, string>): string[] {
  const labels = Object.keys(fields);

  return labels.filter(label => fields[label] === '');
}

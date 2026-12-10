import type { TextInputProps } from 'react-native';

export type RequiredFields = Record<string, string>;

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export interface FormFieldProps extends TextInputProps {
  label: string;
  errorMessage?: string | null;
}

export type SubmitButtonProps = {
  title: string;
  disabled?: boolean;
  onPress: () => void;
} & ({ isBusy: boolean; busyTitle: string } | { isBusy?: false; busyTitle?: never });

export interface SendingState {
  isSending: boolean;
  sendOnce: (send: () => Promise<void>) => Promise<void>;
}

export function findEmptyFieldMessage(fields: RequiredFields): string | null {
  const labels = Object.keys(fields);
  const emptyLabels = labels.filter(label => fields[label] === '');

  if (emptyLabels.length === 0) {
    return null;
  }

  const labelList = emptyLabels.join(', ');
  return `Fill in: ${labelList}`;
}

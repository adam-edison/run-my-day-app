import type { TextInputProps } from 'react-native';

export type RequiredFields = Record<string, string>;

export interface FormErrorMessageProps {
  message: string | null;
}

export interface FormFieldProps extends TextInputProps {
  label: string;
}

export interface SubmitButtonProps {
  title: string;
  busyTitle: string;
  isBusy: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface SendingState {
  isSending: boolean;
  sendOnce: (send: () => Promise<void>) => Promise<void>;
}

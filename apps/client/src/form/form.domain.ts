import type { TextInputProps } from 'react-native';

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

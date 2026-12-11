import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import type { TextInputProps } from 'react-native';

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export interface FormFieldProps extends TextInputProps {
  label: string;
  isLabelShown?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  errorMessage?: string | null;
}

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  disabled?: boolean;
  'aria-busy'?: boolean;
  onPress: () => void;
}

export interface SubmitButtonProps {
  title: string;
  busyTitle: string;
  variant?: ButtonVariant;
  isBusy: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface IconButtonProps {
  label: string;
  icon: LucideIcon;
  disabled?: boolean;
  onPress: () => void;
}

interface ChoiceOption<Value extends string> {
  value: Value;
  label: string;
  isDisabled: boolean;
}

export interface ChoiceGroupProps<Value extends string> {
  label: string;
  options: ChoiceOption<Value>[];
  chosen: Value;
  canEdit: boolean;
  onChoose: (value: Value) => void;
}

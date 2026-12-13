import type { ComponentType, ReactNode } from 'react';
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
  isRequired?: boolean;
  isHighlighted?: boolean;
}

export interface InputStyleInput {
  hasLeading: boolean;
  hasTrailing: boolean;
  isHighlighted: boolean;
}

export interface FieldDescriptionInput {
  message: string | null;
  id: string;
  isRequired: boolean;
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

export interface Choice {
  value: string;
  label: string;
}

export interface ChoicePillProps {
  role: 'radio' | 'checkbox';
  label: string;
  text: string;
  isChosen: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export interface ChoiceFieldProps {
  label: string;
  description?: string;
  choices: Choice[];
  selectedValue: string | null;
  emptyLabel: string;
  errorMessage?: string | null;
  disabled: boolean;
  onChoose: (value: string) => void;
}

export interface IconButtonProps {
  label: string;
  icon: ComponentType<IconProps>;
  caption?: string;
  disabled?: boolean;
  isSkippedByTab?: boolean;
  onPress: () => void;
}

export interface LabeledIconButtonProps {
  label: string;
  shortLabel: string;
  icon: ComponentType<IconProps>;
  variant?: 'plain' | 'primary';
  disabled?: boolean;
  isBusy?: boolean;
  onPress: () => void;
}

export interface IconProps {
  size: number;
  color: string;
  strokeWidth: number;
  'aria-hidden'?: boolean;
}

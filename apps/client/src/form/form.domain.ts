import type { ComponentRef, ComponentType, ReactNode, Ref } from 'react';
import type { TextInput, TextInputProps } from 'react-native';

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export interface FormFieldProps extends TextInputProps {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  isLabelShown?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  errorMessage?: string | null;
  isRequired?: boolean;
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

export interface ChoiceButtonProps {
  label: string;
  valueLabel: string;
  isBare: boolean;
  disabled: boolean;
  clearLabel?: string;
  onPress: () => void;
  onClear?: () => void;
}

export interface ChoiceLabelProps {
  label: string;
  description?: string;
  isShown: boolean;
}

export interface ChoiceRowInput {
  isLabelShown: boolean;
  isCompact: boolean;
}

export interface ChoiceDialogProps {
  label: string;
  description?: string;
  choices: Choice[];
  selectedValue: string | null;
  isOpen: boolean;
  onClose: () => void;
  onChoose: (value: string) => void;
}

export interface ChoiceFieldProps {
  label: string;
  description?: string;
  isLabelShown?: boolean;
  isCompact?: boolean;
  choices: Choice[];
  selectedValue: string | null;
  emptyLabel: string;
  errorMessage?: string | null;
  disabled: boolean;
  clearLabel?: string;
  onChoose: (value: string) => void;
  onClear?: () => void;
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

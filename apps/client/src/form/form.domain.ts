import type { ComponentProps, ComponentRef, ComponentType, ReactNode, Ref, RefObject } from 'react';
import type {
  Animated,
  GestureResponderEvent,
  StyleProp,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
} from 'react-native';

import type { ViewElement } from '../layout/layout.domain';

import type { UnconfirmedSave } from './save-status.domain';

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export const inputPaddingHorizontal = 18;

export interface FormFieldProps extends TextInputProps {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  isLabelShown?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  errorMessage?: string | null;
  hint?: string;
  aboveInput?: ReactNode;
  isRequired?: boolean;
  valueStyle?: Animated.WithAnimatedValue<StyleProp<TextStyle>>;
}

export interface FormFieldMessageProps {
  hint: string;
  errorMessage: string | null;
  nativeID: string;
}

export interface FieldMessageInput {
  hint: string | undefined;
  errorMessage: string | null;
  id: string;
}

export interface FieldDescriptionInput extends FieldMessageInput {
  isRequired: boolean;
}

export interface SearchFieldProps {
  label: string;
  value: string;
  style?: ComponentProps<typeof View>['style'];
  onChangeText: (value: string) => void;
}

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  disabled?: boolean;
  'aria-busy'?: boolean;
  'aria-label'?: string;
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
  isDisabled?: boolean;
}

export interface ChoiceOptionProps {
  choice: Choice;
  isSelected: boolean;
  isOneLine?: boolean;
  onChoose: (value: string) => void;
}

export interface ChoiceFieldProps {
  label: string;
  buttonRef?: Ref<ComponentRef<typeof View>>;
  isLabelShown?: boolean;
  description?: string;
  choices: Choice[];
  selectedValue: string | null;
  emptyLabel: string;
  errorMessage?: string | null;
  disabled: boolean;
  search?: ChoiceSearch;
  clear?: ChoiceClear;
  isStacked?: boolean;
  isOneLine?: boolean;
  shownValue?: string;
  isChosenAfterClose?: boolean;
  onChoose: (value: string) => void;
}

interface ChoiceSearch {
  label: string;
  filter: (text: string) => Choice[];
  toNoMatchMessage: (text: string) => string;
}

interface ChoiceClear {
  label: string;
  onPress: () => void;
}

export interface ChoiceSearchFieldProps {
  search: ChoiceSearch;
  text: string;
  hasMatches: boolean;
  onChangeText: (text: string) => void;
}

export interface ChoiceFieldLabelProps {
  label: string;
  description: string | undefined;
}

export interface CheckboxFieldProps {
  label: string;
  hint: string;
  isChecked: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export interface ChoicePillProps {
  label: string;
  text: string;
  isChosen: boolean;
  isDisabled: boolean;
  onPress: () => void;
}

export interface IconButtonProps {
  ref?: Ref<ComponentRef<typeof View>>;
  label: string;
  icon: ComponentType<IconProps>;
  caption?: string;
  disabled?: boolean;
  isSkippedByTab?: boolean;
  menuState?: 'open' | 'closed';
  isPressed?: boolean;
  tone?: 'muted' | 'destructive';
  onPress: (event: GestureResponderEvent) => void;
}

export interface FieldClearButtonProps {
  label: string;
  disabled?: boolean;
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

export interface WebKeyPress {
  key: string;
  isComposing?: boolean;
  keyCode?: number;
  shiftKey?: boolean;
}

export interface AddFormTexts {
  formLabel: string;
  fieldLabel: string;
  placeholder: string;
  savingMessage: string;
}

export interface AddFormProps {
  texts: AddFormTexts;
  value: string;
  fieldError: string | null;
  saveError: string | null;
  canAdd: boolean;
  isSaving: boolean;
  unconfirmedSave: UnconfirmedSave | null;
  autoFocus?: boolean;
  leading?: ReactNode;
  fieldProps?: TextInputProps;
  fieldRef?: Ref<ComponentRef<typeof TextInput>>;
  onChangeValue: (value: string) => void;
  onSubmit: () => void;
}

export interface LeaveConfirmationProps {
  isOpen: boolean;
  reason: string;
  onLeave: () => void;
  onCancel: () => void;
}

export interface ElementKeyDownInput {
  elementRef: RefObject<ViewElement | null>;
  onKeyDown: ((event: KeyboardEvent) => void) | undefined;
}

export interface ReadOnlyFieldsProps {
  isReadOnly: boolean;
  children: ReactNode;
}

import type {
  ComponentProps,
  ComponentRef,
  PropsWithChildren,
  ReactNode,
  Ref,
  RefObject,
} from 'react';
import type { Animated, StyleProp, TextInput, TextInputProps, TextStyle, View } from 'react-native';

import type { ViewElement } from '../layout/layout.domain';

import type { UnconfirmedSave } from './save-status.domain';

export interface MoreMenuProps {
  children: (close: () => void) => ReactNode;
}

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export const inputPaddingHorizontal = 12;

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
  isIconShown?: boolean;
  style?: ComponentProps<typeof View>['style'];
  onChangeText: (value: string) => void;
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

export interface TickBoxProps {
  isChecked: boolean;
}

export interface SwitchMarkProps {
  isOn: boolean;
}

export type SwitchFieldProps = PropsWithChildren<{
  label: string;
  isOn: boolean;
  isDisabled?: boolean;
  onChange: (isOn: boolean) => void;
}>;

export interface ChoicePillProps {
  label: string;
  text: string;
  isChosen: boolean;
  isDisabled: boolean;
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

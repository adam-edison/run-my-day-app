import type { ComponentProps, ComponentRef, ReactNode, Ref, RefObject } from 'react';
import type { Animated, StyleProp, TextInput, TextInputProps, TextStyle, View } from 'react-native';

import type { MenuControls, ViewElement } from '../layout/layout.domain';

import type { UnconfirmedSave } from './save-status.domain';

export interface MoreMenuProps {
  buttonRef?: Ref<ViewElement>;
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

interface ChoiceMenuContents {
  label: string;
  choices: Choice[];
  selectedValue: string | null;
  isChosenAfterClose?: boolean;
  onChoose: (value: string) => void;
}

export interface ChoiceMenuProps extends ChoiceMenuContents {
  menu: MenuControls;
}

export interface ChoiceBoxProps extends ChoiceMenuContents {
  valueText: string;
  isDisabled: boolean;
}

export interface ChoiceRowProps extends ChoiceBoxProps {
  info?: string;
  buttonRef?: Ref<ViewElement>;
}

export interface SwitchRowProps {
  label: string;
  info?: string;
  isOn: boolean;
  isDisabled: boolean;
  onChange: (isOn: boolean) => void;
}

export interface ChoiceOptionProps {
  choice: Choice;
  isSelected: boolean;
  isOneLine?: boolean;
  onChoose: (value: string) => void;
}

export interface ChoiceFieldProps {
  label: string;
  description?: string;
  choices: Choice[];
  selectedValue: string | null;
  emptyLabel: string;
  errorMessage?: string | null;
  disabled: boolean;
  search?: ChoiceSearch;
  isOneLine?: boolean;
  onChoose: (value: string) => void;
}

interface ChoiceSearch {
  label: string;
  filter: (text: string) => Choice[];
  toNoMatchMessage: (text: string) => string;
}

export interface ChoiceSearchFieldProps {
  search: Pick<ChoiceSearch, 'label' | 'toNoMatchMessage'>;
  text: string;
  hasMatches: boolean;
  onChangeText: (text: string) => void;
}

export interface ChoiceFieldLabelProps {
  label: string;
  description: string | undefined;
}

export interface TickBoxProps {
  isChecked: boolean;
}

export interface SwitchMarkProps {
  isOn: boolean;
}

export interface ChoicePillProps {
  label: string;
  text: string;
  isStretched?: boolean;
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

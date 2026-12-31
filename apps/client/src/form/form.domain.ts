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

import type { MenuControls, ViewElement } from '../layout/layout.domain';

export interface MoreMenuProps {
  buttonRef?: Ref<ViewElement>;
  children: (close: () => void) => ReactNode;
}

export interface FormErrorMessageProps {
  message: string | null;
  nativeID?: string;
}

export const inputPaddingHorizontal = 12;

export interface SegmentedChoiceProps<Value extends string> {
  label: string;
  choices: readonly { value: Value; label: string }[];
  chosenValue: Value;
  onChoose: (value: Value) => void;
}

export interface ChoiceSegmentProps {
  label: string;
  isChosen: boolean;
  onChoose: () => void;
}

export interface FormFieldProps extends TextInputProps {
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  isLabelShown?: boolean;
  isCompact?: boolean;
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
  ref?: Ref<ComponentRef<typeof TextInput>>;
  label: string;
  value: string;
  isIconShown?: boolean;
  autoFocus?: boolean;
  style?: ComponentProps<typeof View>['style'];
  onChangeText: (value: string) => void;
}

export interface Choice {
  value: string;
  label: string;
  explanation?: string;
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
  buttonRef?: Ref<ViewElement>;
}

export interface ChoiceRowButtonProps extends Omit<SettingValueButtonProps, 'icon'> {
  buttonRef?: Ref<ViewElement>;
}

export interface SettingValueButtonProps {
  icon: ComponentType<IconProps>;
  label: string;
  valueText: string;
  popup: 'menu' | 'dialog';
  isOpen: boolean;
  isDisabled: boolean;
  onPress: (event: GestureResponderEvent) => void;
}

export interface SettingChoiceRowProps extends ChoiceMenuContents {
  icon: ComponentType<IconProps>;
  valueText: string;
  isDisabled?: boolean;
}

export interface SettingSwitchProps {
  label: string;
  note?: string;
  isOn: boolean;
  isDisabled: boolean;
  onChange: (isOn: boolean) => void;
}

export interface SwitchRowProps {
  label: string;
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
  choices: Choice[];
  selectedValue: string | null;
  emptyLabel: string;
  disabled: boolean;
  search: ChoiceSearch;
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
  hasIcon: boolean;
  onChangeText: (text: string) => void;
}

export interface NumberDialogProps {
  title: string;
  fieldLabel: string;
  unit: string;
  text: string;
  errorMessage: string | null;
  isOpen: boolean;
  isSaving?: boolean;
  onChange: (text: string) => void;
  onClose: () => void;
  onSave: () => void;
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

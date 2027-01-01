import type { ComponentRef, ComponentType, Ref } from 'react';
import type { GestureResponderEvent, View } from 'react-native';

import type { IconProps } from './form.domain';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface PressEvent {
  timeStamp: number;
  nativeEvent?: object;
}

export interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  icon?: ComponentType<IconProps>;
  size?: 'small' | 'normal' | 'wide' | 'large';
  disabled?: boolean;
  'aria-busy'?: boolean;
  'aria-label'?: string;
  onPressStart?: (event: PressEvent) => void;
  onPress: (event: PressEvent) => void;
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
  ref?: Ref<ComponentRef<typeof View>>;
  label: string;
  icon: ComponentType<IconProps>;
  caption?: string;
  disabled?: boolean;
  isSkippedByTab?: boolean;
  menuState?: 'open' | 'closed';
  isPressed?: boolean;
  isInBar?: boolean;
  tone?: 'plain' | 'muted' | 'destructive' | 'focus';
  onPressStart?: (event: PressEvent) => void;
  onPress: (event: GestureResponderEvent) => void;
}

export interface WordButtonProps {
  text: string;
  label?: string;
  icon?: ComponentType<IconProps>;
  isStrong?: boolean;
  isBusy?: boolean;
  isDisabled?: boolean;
  onPress: () => void;
}

export interface FieldIconButtonProps {
  label: string;
  icon: ComponentType<IconProps>;
  isDisabled?: boolean;
  isSkippedByTab?: boolean;
  isBoxed?: boolean;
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

export interface TextButtonProps {
  title: string;
  icon?: ComponentType<IconProps>;
  onPress: () => void;
}

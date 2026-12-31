import type { ReactNode } from 'react';
import type { GestureResponderEvent } from 'react-native';

export interface MenuItemProps {
  label: string;
  explanation?: string;
  spokenLabel?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  isBusy?: boolean;
  isDisabled?: boolean;
  isChosen?: boolean;
  isSwitchedOn?: boolean;
  isOption?: boolean;
  onPress: (event: GestureResponderEvent) => void;
}

export type MenuItemTextProps = Pick<MenuItemProps, 'label' | 'explanation' | 'isChosen'>;

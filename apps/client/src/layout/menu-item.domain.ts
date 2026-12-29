import type { ReactNode } from 'react';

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
  onPress: () => void;
}

export type MenuItemTextProps = Pick<MenuItemProps, 'label' | 'explanation' | 'isChosen'>;

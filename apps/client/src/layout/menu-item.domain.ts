import type { ReactNode } from 'react';

import type { PressEvent } from '../form/button.domain';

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
  onPressStart?: (event: PressEvent) => void;
  onPress: (event: PressEvent) => void;
}

export type MenuItemTextProps = Pick<MenuItemProps, 'label' | 'explanation' | 'isChosen'>;

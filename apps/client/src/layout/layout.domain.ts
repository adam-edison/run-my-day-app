import type { PropsWithChildren, ReactNode } from 'react';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setCount: (count: number | null) => void;
}

export type DialogProps = PropsWithChildren<{
  title: string;
  isOpen: boolean;
  isDismissible?: boolean;
  onClose: () => void;
}>;

export interface MenuItemProps {
  label: string;
  isBusy?: boolean;
  onPress: () => void;
}

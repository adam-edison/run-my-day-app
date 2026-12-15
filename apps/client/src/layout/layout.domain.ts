import type { ComponentRef, PropsWithChildren, ReactNode, RefObject } from 'react';
import type { View } from 'react-native';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setCount: (count: number | null) => void;
}

export type ViewElement = ComponentRef<typeof View>;

export interface EscapeListenerInput {
  onEscape: () => void;
  insideRef?: RefObject<ViewElement | null>;
}

export type DialogProps = PropsWithChildren<{
  title: string;
  isOpen: boolean;
  isDismissible?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  isFullScreenOnPhone?: boolean;
  onClose: () => void;
}>;

export type DialogHeaderProps = Pick<DialogProps, 'title' | 'header' | 'onClose'> & {
  isDismissible: boolean;
};

export type DialogContentsProps = Pick<DialogProps, 'footer' | 'children'>;

export interface MenuItemProps {
  label: string;
  leading?: ReactNode;
  isBusy?: boolean;
  isDisabled?: boolean;
  isChosen?: boolean;
  onPress: () => void;
}

export interface MenuTriggerBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MenuAnchor {
  top: number;
  right: number;
}

export type MenuProps = PropsWithChildren<{
  label: string;
  isOpen: boolean;
  anchor: MenuAnchor | null;
  footer: ReactNode;
  onClose: () => void;
}>;

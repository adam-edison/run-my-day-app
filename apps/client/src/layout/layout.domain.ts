import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { ComponentRef, PropsWithChildren, ReactNode } from 'react';
import type { GestureResponderEvent, StyleProp, View, ViewStyle } from 'react-native';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setCount: (count: number | null) => void;
  setTitle: (title: string | null) => void;
  setTitleHidden: (isHidden: boolean) => void;
  setSaveStatus: (status: SaveStatus | null) => void;
}

export type CardSectionProps = PropsWithChildren<{
  position: 'top' | 'middle' | 'bottom';
  style?: StyleProp<ViewStyle>;
}>;

export type ViewElement = ComponentRef<typeof View>;

export interface EscapeLayer {
  onEscape: (() => void) | null;
}

export type DialogProps = PropsWithChildren<{
  title: string;
  isOpen: boolean;
  isDismissible?: boolean;
  isHeaderHidden?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  isFullScreenOnPhone?: boolean;
  scrollRequest?: DialogScrollRequest;
  onShow?: () => void;
  onDismiss?: () => void;
  onEscape?: () => void;
  onClose: () => void;
}>;

interface DialogScrollRequest {
  edge: 'start' | 'end' | null;
  count: number;
}

export type AnchoredDialogProps = PropsWithChildren<{
  title: string;
  isOpen: boolean;
  top: number | null;
  onClose: () => void;
}>;

export type DialogHeaderProps = Pick<DialogProps, 'title' | 'header' | 'onClose'> & {
  isHidden?: boolean;
  isDismissible: boolean;
};

export type DialogContentsProps = Pick<DialogProps, 'footer' | 'scrollRequest' | 'children'>;

export type ScrollingDialogContentsProps = Required<Pick<DialogContentsProps, 'footer'>> &
  Pick<DialogContentsProps, 'scrollRequest' | 'children'>;

export interface DialogScrollView {
  offset: number;
  height: number;
  contentHeight: number;
}

export interface MenuItemProps {
  label: string;
  spokenLabel?: string;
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
  bottom: number;
  roomBelow: number;
  roomAbove: number;
  left?: number;
  right?: number;
}

export interface MenuPosition {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  maxHeight: number;
}

export type MenuProps = PropsWithChildren<{
  label: string;
  isOpen: boolean;
  anchor: MenuAnchor | null;
  footer: ReactNode;
  onClose: () => void;
}>;

export type MenuPopupProps = Omit<MenuProps, 'isOpen' | 'onClose'>;

export type MenuFieldProps = PropsWithChildren<{
  label: string;
  valueLabel: string;
  leading: ReactNode;
  isEmpty?: boolean;
  isFirst?: boolean;
  canChoose: boolean;
  isSlidingIn?: boolean;
  isOpen: boolean;
  onOpen: (event: GestureResponderEvent) => void;
}>;

export type PopoverProps = PropsWithChildren<{
  isOpen: boolean;
  anchor: MenuAnchor | null;
  onClose: () => void;
}>;

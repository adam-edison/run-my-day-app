import type { SaveStatus } from '@run-my-day/core/task-editor';
import type { ComponentRef, ComponentType, PropsWithChildren, ReactNode, Ref } from 'react';
import type { GestureResponderEvent, StyleProp, View, ViewProps, ViewStyle } from 'react-native';

import type { IconProps } from '../form/form.domain';

export interface ScreenHeaderActions {
  start: ReactNode;
  end: ReactNode;
}

export interface ScreenTitleNote {
  text: string;
  place: 'above' | 'below' | 'beside';
}

export interface ScreenSlots {
  setFooter: (footer: ReactNode) => void;
  setHeaderActions: (actions: ScreenHeaderActions | null) => void;
  setTitle: (title: string | null) => void;
  setTitleNote: (note: ScreenTitleNote | null) => void;
  setSaveStatus: (status: SaveStatus | null) => void;
}

export interface PageMessageProps {
  kind: 'loading' | 'failed' | 'empty';
  message: string;
  addAction?: { title: string; onPress: () => void };
  onRetry?: () => void;
}

export const cardPadding = 15;

export const pageColumn = {
  flexGrow: 1,
  width: '100%',
  maxWidth: 560,
  alignSelf: 'center',
} as const;

export const hiddenHeading = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  opacity: 0,
} as const;

export type RowListProps = PropsWithChildren<{ label: string }>;

export type RowListItemProps = PropsWithChildren<{
  index: number;
  isCurrent?: boolean;
  style?: StyleProp<ViewStyle>;
}>;

export type ViewElement = ComponentRef<typeof View>;

export type RaisedSurfaceProps = ViewProps & {
  shape: 'menu' | 'dialog' | 'sheet' | 'drawer';
  ref?: Ref<ViewElement>;
};

export interface PanelHeaderProps {
  title: string;
  closeLabel?: string;
  onClose: () => void;
}

export type DrawerProps = PropsWithChildren<
  PanelHeaderProps & { isOpen: boolean; onDismiss?: () => void }
>;

export type SheetProps = DrawerProps;

export type EdgePanelProps = SheetProps & {
  shape: 'drawer' | 'sheet';
  scrimStyle: StyleProp<ViewStyle>;
  style: StyleProp<ViewStyle>;
};

export type AnchoredModalProps = PropsWithChildren<{ isOpen: boolean; onClose: () => void }>;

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
  isNearTop?: boolean;
  scrollRequest?: DialogScrollRequest;
  onShow?: () => void;
  onDismiss?: () => void;
  onEscape?: () => void;
  onPressOutside?: () => void;
  onClose: () => void;
}>;

interface DialogScrollRequest {
  edge: 'start' | 'end' | null;
  count: number;
}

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

export type PageSearchLineProps = PropsWithChildren<{
  label: string;
  search: string;
  trailing?: ReactNode;
  onSearch: (text: string) => void;
}>;

export interface MenuIconProps {
  icon: ComponentType<IconProps>;
}

export interface MenuItemProps {
  label: string;
  spokenLabel?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  isBusy?: boolean;
  isDisabled?: boolean;
  isChosen?: boolean;
  isSwitchedOn?: boolean;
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

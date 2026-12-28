import type { ComponentRef, ComponentType, PropsWithChildren, ReactNode, Ref } from 'react';
import type { GestureResponderEvent, StyleProp, View, ViewProps, ViewStyle } from 'react-native';

import type { IconProps } from '../form/form.domain';

export interface PageMessageProps {
  kind: 'loading' | 'failed' | 'empty';
  message: string;
  addAction?: { title: string; onPress: () => void };
  onRetry?: () => void;
}

export interface PageLineTitleProps {
  name: string;
  count: number;
}

export const cardPadding = 15;

export const listHeadingHeight = 31;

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

export type SheetProps = DrawerProps & {
  header?: ReactNode;
  isTall?: boolean;
  hasList?: boolean;
};

export type EdgePanelProps = Omit<SheetProps, 'isTall'> & {
  shape: 'drawer' | 'sheet';
  scrimStyle: StyleProp<ViewStyle>;
  style: StyleProp<ViewStyle>;
};

export type AnchoredModalProps = PropsWithChildren<{
  isOpen: boolean;
  onDismiss?: () => void;
  onClose: () => void;
}>;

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
  hasHeaderBar?: boolean;
  isNearTop?: boolean;
  onShow?: () => void;
  onDismiss?: () => void;
  onEscape?: () => void;
  onPressOutside?: () => void;
  onClose: () => void;
}>;

export interface ScrollRequest {
  edge: 'start' | 'end' | null;
  count: number;
}

export interface FullPageHeaderProps {
  title: string;
  onBack?: () => void;
  onClose: () => void;
}

export type FullPageProps = PropsWithChildren<
  FullPageHeaderProps & {
    label: string;
    isOpen: boolean;
    footer: ReactNode;
    scrollRequest: ScrollRequest;
    onShow?: () => void;
  }
>;

export type OptionLineProps = PropsWithChildren<{
  isTall?: boolean;
}>;

export type OptionRowProps = PropsWithChildren<{
  label: string;
  info?: string;
  isTall?: boolean;
}>;

export type RowNoteProps = PropsWithChildren;

export type DialogHeaderProps = Pick<DialogProps, 'title' | 'header' | 'onClose'> & {
  isHidden?: boolean;
  isBar?: boolean;
  isDismissible: boolean;
};

export type DialogContentsProps = Pick<DialogProps, 'footer' | 'children'>;

export type ScrollingDialogContentsProps = Required<Pick<DialogContentsProps, 'footer'>> &
  Pick<DialogContentsProps, 'children'>;

export interface DialogScrollView {
  offset: number;
  height: number;
  contentHeight: number;
}

export interface ChosenMarkProps {
  isShown?: boolean;
}

export type PageSearchLineProps = PropsWithChildren<{
  label: string;
  search: string;
  tools?: ReactNode;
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
  isOption?: boolean;
  onPress: () => void;
}

export type ListHeadingProps = Pick<PanelHeaderProps, 'title'>;

export type SheetHeadingProps = Pick<PanelHeaderProps, 'title'>;

export type SectionHeaderProps = PropsWithChildren<{
  ref?: Ref<ViewElement>;
  title: string;
  detail?: string;
}>;

export interface MenuTriggerBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MenuAnchor {
  minWidth: number;
  top: number;
  bottom: number;
  roomBelow: number;
  roomAbove: number;
  left?: number;
  right?: number;
}

export interface MenuControls {
  isOpen: boolean;
  anchor: MenuAnchor | null;
  open: (event: GestureResponderEvent) => void;
  close: () => void;
}

export interface MenuPosition {
  minWidth: number;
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
  onDismiss?: () => void;
  onClose: () => void;
}>;

export type MenuPopupProps = Omit<MenuProps, 'isOpen' | 'onDismiss' | 'onClose'>;

export type MenuFieldProps = PropsWithChildren<{
  label: string;
  valueLabel: string;
  leading: ReactNode;
  isEmpty?: boolean;
  canChoose: boolean;
  isSlidingIn?: boolean;
  isOpen: boolean;
  onOpen: (event: GestureResponderEvent) => void;
}>;

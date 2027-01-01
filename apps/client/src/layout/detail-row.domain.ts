import type { ReactNode, Ref } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { ViewElement } from './layout.domain';

interface DetailRowContent {
  label: string;
  value: string;
  icon: ReactNode;
  badge?: ReactNode;
  note?: string;
  isOneLine?: boolean;
  isLabelWide?: boolean;
  arrow?: 'menu' | 'dialog' | 'page';
  isEmpty?: boolean;
  isCrossedOut?: boolean;
  isSlidingIn?: boolean;
  canPress?: boolean;
}

export interface DetailRowContentsProps extends DetailRowContent {
  hasTrailing: boolean;
}

export type DetailRowValueProps = Omit<
  DetailRowContentsProps,
  'label' | 'isLabelWide' | 'icon' | 'arrow' | 'canPress' | 'hasTrailing'
>;

export interface DetailRowProps extends DetailRowContent {
  ref?: Ref<ViewElement>;
  spokenValue?: string;
  errorId?: string;
  trailing?: ReactNode;
  isMenuOpen?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
}

export const detailRowLineHeight = 21;

export const detailRowPadding = 9;

export const detailRowTrailingWidth = 40;

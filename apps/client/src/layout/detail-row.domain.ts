import type { ReactNode, Ref } from 'react';
import type { GestureResponderEvent } from 'react-native';

import type { ViewElement } from './layout.domain';

interface DetailRowContent {
  label: string;
  value: string;
  icon: ReactNode;
  badge?: ReactNode;
  arrow?: 'menu' | 'dialog';
  isEmpty?: boolean;
  isCrossedOut?: boolean;
  isSlidingIn?: boolean;
  canPress?: boolean;
}

export interface DetailRowContentsProps extends DetailRowContent {
  trailingSpace: number;
}

export type DetailRowValueProps = Omit<
  DetailRowContentsProps,
  'label' | 'icon' | 'arrow' | 'canPress'
>;

export interface DetailRowProps extends DetailRowContent {
  ref?: Ref<ViewElement>;
  spokenValue?: string;
  errorId?: string;
  trailing?: ReactNode;
  isFirst?: boolean;
  isMenuOpen?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
}

export const detailRowLineHeight = 22;

export const detailRowPadding = 13;

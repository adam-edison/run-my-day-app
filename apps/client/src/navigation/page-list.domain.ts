import type { ReactNode } from 'react';

export interface PageListViewport {
  top: number;
  height: number;
}

export interface PageListItemLayout {
  length: number;
  offset: number;
  index: number;
}

export interface PageListProps<Item> {
  label: string;
  itemHeight: number | ((item: Item) => number);
  data: Item[];
  isSticky?: (item: Item) => boolean;
  header?: ReactNode;
  footer?: ReactNode;
  scrollResetKey?: number | string;
  revealedKey?: string | null;
  onEndReached?: () => void;
  keyExtractor: (item: Item) => string;
  renderItem: (item: Item, index: number) => ReactNode;
}

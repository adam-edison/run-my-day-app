import type { PropsWithChildren } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import type { PageListProps } from './navigation.domain';

export const edgeScrollZoneHeight = 75;

export const maxEdgeScrollSpeed = 1000;

export const dragAnimationMilliseconds = 300;

export const noDraggedIndex = -1;

export interface PageListMove<Item> {
  items: Item[];
  item: Item;
  toIndex: number;
}

interface PageListDrag<Item> {
  handleWidth: number;
  onMove: (move: PageListMove<Item>) => void;
}

export interface DraggablePageListProps<Item> extends Pick<
  PageListProps<Item>,
  'label' | 'data' | 'onEndReached' | 'keyExtractor' | 'renderItem'
> {
  itemHeight: number;
  drag: PageListDrag<Item>;
}

export type PageListDragInput<Item> = Pick<
  DraggablePageListProps<Item>,
  'data' | 'itemHeight' | 'drag' | 'keyExtractor'
>;

export interface DraggedPageListItem<Item> {
  items: Item[];
  item: Item;
  index: number;
}

interface RowDragState {
  fromIndex: SharedValue<number>;
  toIndex: SharedValue<number>;
  isDropping: SharedValue<boolean>;
}

export interface PageListDragValues extends RowDragState {
  scrollOffset: SharedValue<number>;
  pointerY: SharedValue<number>;
  grabbedY: SharedValue<number>;
  liftedTop: SharedValue<number>;
  scale: SharedValue<number>;
}

export interface PageListRows {
  itemHeight: number;
  itemCount: number;
}

export interface DraggableRowProps extends PropsWithChildren {
  index: number;
  itemHeight: number;
  dragState: RowDragState;
}

export interface TargetIndexInput extends PageListRows {
  rowTop: number;
}

export interface EdgeScrollInput {
  scrollOffset: number;
  pointerY: number;
  viewportHeight: number;
  contentHeight: number;
  elapsedMilliseconds: number;
}

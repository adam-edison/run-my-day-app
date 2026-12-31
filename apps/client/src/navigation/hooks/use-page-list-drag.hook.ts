import { useLayoutEffect, useRef, useState } from 'react';
import type { FlatList, LayoutChangeEvent } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  scrollTo,
  useAnimatedRef,
  useAnimatedStyle,
  useFrameCallback,
  useScrollOffset,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  dropRow,
  followPointer,
  isFollowingPointer,
  isRowLiftable,
  liftRow,
} from '../page-list-drag.animations';
import {
  type DraggedPageListItem,
  noDraggedIndex,
  type PageListDragInput,
} from '../page-list-drag.domain';
import { toEdgeScrollOffset, toItemsDuringDrag } from '../page-list-drag.helpers';

export function usePageListDrag<Item>({
  data,
  headerHeight = 0,
  itemHeight,
  drag,
  keyExtractor,
}: PageListDragInput<Item>) {
  const list = useAnimatedRef<FlatList<Item>>();
  const scrollOffset = useScrollOffset(list);
  const viewportHeight = useSharedValue(0);
  const fromIndex = useSharedValue(noDraggedIndex);
  const toIndex = useSharedValue(noDraggedIndex);
  const isDropping = useSharedValue(false);
  const pointerY = useSharedValue(0);
  const grabbedY = useSharedValue(0);
  const liftedTop = useSharedValue(0);
  const scale = useSharedValue(1);
  const dragState = { fromIndex, toIndex, isDropping };
  const values = { ...dragState, scrollOffset, pointerY, grabbedY, liftedTop, scale };
  const draggedRef = useRef<DraggedPageListItem<Item> | null>(null);
  const [dragged, setDragged] = useState<DraggedPageListItem<Item> | null>(null);
  const [dropCount, setDropCount] = useState(0);
  const shownItems = toItemsDuringDrag(dragged?.items ?? null, data, keyExtractor);
  const { fixedIndex = noDraggedIndex } = drag;
  const rows = { headerHeight, itemHeight, itemCount: shownItems.length, fixedIndex };

  if (dragged !== null && dragged.items !== shownItems) {
    setDragged({ ...dragged, items: shownItems });
  }

  useLayoutEffect(() => {
    fromIndex.set(noDraggedIndex);
    toIndex.set(noDraggedIndex);
    isDropping.set(false);
  }, [dropCount, fromIndex, toIndex, isDropping]);

  const edgeScroll = useFrameCallback(({ timeSincePreviousFrame }) => {
    const offset = toEdgeScrollOffset({
      scrollOffset: scrollOffset.get(),
      pointerY: pointerY.get(),
      viewportHeight: viewportHeight.get(),
      contentHeight: headerHeight + rows.itemCount * itemHeight,
      elapsedMilliseconds: timeSincePreviousFrame ?? 0,
    });

    if (isFollowingPointer(values) && offset !== scrollOffset.get()) {
      const heldY = pointerY.get();
      scrollTo(list, 0, offset, false);
      scrollOffset.set(offset);
      followPointer(values, rows, heldY);
    }
  }, false);

  const { startDrag, finishDrag } = {
    startDrag(): void {
      const index = fromIndex.get();
      const item = data[index];
      draggedRef.current = item === undefined ? null : { items: data, item, index };
      setDragged(draggedRef.current);
      edgeScroll.setActive(true);
    },
    finishDrag(index: number): void {
      const { current } = draggedRef;

      if (current !== null && current.index !== index) {
        drag.onMove({ items: shownItems, item: current.item, toIndex: index });
      }

      edgeScroll.setActive(false);
      draggedRef.current = null;
      setDragged(null);
      setDropCount(count => count + 1);
    },
  };

  const gesture = usePanGesture({
    minDistance: 0,
    maxPointers: 1,
    shouldCancelWhenOutside: false,
    hitSlop: { left: 0, width: drag.handleWidth },
    onActivate: event => {
      if (isRowLiftable(values, rows, event.y)) {
        liftRow(values, rows, event.y);
        scheduleOnRN(startDrag);
      }
    },
    onUpdate: event => {
      if (isFollowingPointer(values)) {
        followPointer(values, rows, event.y);
      }
    },
    onFinalize: () => {
      if (isFollowingPointer(values)) {
        dropRow(values, rows, finishDrag);
      }
    },
  });

  const liftedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: liftedTop.get() }, { scale: scale.get() }],
  }));

  return {
    list,
    gesture,
    dragged,
    shownItems,
    dragState,
    liftedStyle,
    measureViewport(event: LayoutChangeEvent): void {
      viewportHeight.set(event.nativeEvent.layout.height);
    },
  };
}

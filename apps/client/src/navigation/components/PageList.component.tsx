import { useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, type ViewStyle } from 'react-native';

import { useEndReached } from '../hooks/use-end-reached.hook';
import type { PageListProps } from '../page-list.domain';
import {
  pageListWindow,
  toItemLayouts,
  toStickyHeight,
  toStickyIndices,
} from '../page-list.helpers';

export function PageList<Item>({
  label,
  itemHeight,
  data,
  isSticky,
  header = null,
  headerHeight = 0,
  footer = null,
  scrollResetKey,
  revealedKey = null,
  onEndReached,
  keyExtractor,
  renderItem,
}: PageListProps<Item>) {
  const list = useRef<FlatList<Item>>(null);
  const endReached = useEndReached(onEndReached);
  const shownKey = useRef(scrollResetKey);
  const layouts = useMemo(() => toItemLayouts(data, itemHeight), [data, itemHeight]);
  const stickyIndices = useMemo(() => toStickyIndices(data, isSticky), [data, isSticky]);

  const scrollPaddingTop = toStickyHeight(layouts, stickyIndices);

  useEffect(() => {
    if (shownKey.current !== scrollResetKey) {
      shownKey.current = scrollResetKey;
      list.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [scrollResetKey]);

  const revealedIndex = data.findIndex(item => keyExtractor(item) === revealedKey);

  useEffect(() => {
    if (revealedIndex >= 0) {
      list.current?.scrollToIndex({ index: revealedIndex, viewPosition: 0.5, animated: false });
    }
  }, [revealedIndex]);

  return (
    <FlatList
      {...pageListWindow}
      ref={list}
      role="list"
      aria-label={label}
      style={[styles.list, { scrollPaddingTop } as ViewStyle]}
      keyboardShouldPersistTaps="handled"
      data={data}
      {...endReached}
      getItemLayout={(_, index) => {
        const { length, offset } = layouts[index] ?? { length: 0, offset: 0 };
        return { length, offset: headerHeight + offset, index };
      }}
      stickyHeaderIndices={stickyIndices}
      keyExtractor={keyExtractor}
      renderItem={({ item, index }) => <>{renderItem(item, index)}</>}
      ListHeaderComponent={<>{header}</>}
      ListFooterComponent={<>{footer}</>}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, minHeight: 0 },
});

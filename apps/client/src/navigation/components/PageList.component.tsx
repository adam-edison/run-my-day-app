import { useEffect, useMemo, useRef } from 'react';
import { FlatList, StyleSheet, type ViewStyle } from 'react-native';

import type { PageListProps } from '../navigation.domain';
import { toItemLayouts, toStickyHeight, toStickyIndices } from '../page-list.helpers';

export function PageList<Item>({
  label,
  itemHeight,
  data,
  isSticky,
  header = null,
  footer = null,
  scrollResetKey,
  keyExtractor,
  renderItem,
}: PageListProps<Item>) {
  const list = useRef<FlatList<Item>>(null);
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

  return (
    <FlatList
      ref={list}
      role="list"
      aria-label={label}
      style={[styles.list, { scrollPaddingTop } as ViewStyle]}
      keyboardShouldPersistTaps="handled"
      data={data}
      getItemLayout={(_, index) => layouts[index] ?? { length: 0, offset: 0, index }}
      stickyHeaderIndices={stickyIndices}
      keyExtractor={keyExtractor}
      initialNumToRender={12}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={20}
      windowSize={3}
      renderItem={({ item, index }) => <>{renderItem(item, index)}</>}
      ListHeaderComponent={<>{header}</>}
      ListFooterComponent={<>{footer}</>}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, minHeight: 0 },
});

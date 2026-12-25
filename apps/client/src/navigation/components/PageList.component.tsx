import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet } from 'react-native';

import type { PageListProps } from '../navigation.domain';

export function PageList<Item>({
  label,
  itemHeight,
  data,
  header = null,
  footer = null,
  scrollResetKey,
  keyExtractor,
  renderItem,
}: PageListProps<Item>) {
  const list = useRef<FlatList<Item>>(null);
  const shownKey = useRef(scrollResetKey);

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
      style={styles.list}
      keyboardShouldPersistTaps="handled"
      data={data}
      getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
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

import { useContext, useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { ScreenListContext } from '../screen-list.context';
import type { PageListProps } from '../navigation.domain';

export function PageList<Item>({
  label,
  itemHeight,
  data,
  header,
  footer,
  scrollResetKey,
  keyExtractor,
  renderItem,
}: PageListProps<Item>) {
  const page = useContext(ScreenListContext);
  const list = useRef<FlatList<Item>>(null);
  const shownKey = useRef(scrollResetKey);

  useEffect(() => {
    if (shownKey.current !== scrollResetKey) {
      shownKey.current = scrollResetKey;
      list.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [scrollResetKey]);

  if (page === null) {
    throw new Error('PageList needs a ScreenLayout with hasList.');
  }

  return (
    <FlatList
      {...page.scrollProps}
      ref={list}
      role="list"
      aria-label={label}
      contentContainerStyle={[page.contentStyle, styles.content]}
      data={data}
      getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
      keyExtractor={keyExtractor}
      initialNumToRender={12}
      maxToRenderPerBatch={10}
      updateCellsBatchingPeriod={20}
      windowSize={3}
      renderItem={({ item, index }) => (
        <View style={page.columnStyle}>{renderItem(item, index)}</View>
      )}
      ListHeaderComponent={
        <View style={page.columnStyle}>
          {page.header}
          {header}
        </View>
      }
      ListFooterComponent={<View style={page.columnStyle}>{footer}</View>}
    />
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'stretch' },
});

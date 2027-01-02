import { Fragment, type PropsWithChildren, type ReactElement, useState } from 'react';
import { View } from 'react-native';
import type { SortableGridDragEndParams, SortableGridProps } from 'react-native-sortables';

const rowHeight = 42;

export default { Grid: SortableGridFake, Handle: SortableHandleFake };

export function useCommonValuesContext() {
  return { activeAnimationProgress: { get: () => 0 } };
}

export function useItemContext() {
  return { isActive: { get: () => false } };
}

function SortableGridFake<Item>({
  data,
  renderItem,
  keyExtractor,
  strategy,
  onDragStart,
  onDragEnd,
}: SortableGridProps<Item>): ReactElement {
  const rows = data.map((item, index) => ({ item, key: keyExtractor?.(item) ?? String(index) }));
  const dataKeys = rows.map(row => row.key).join();
  const [moved, setMoved] = useState<{ dataKeys: string; keys: string[] } | null>(null);
  const keys = moved?.dataKeys === dataKeys ? moved.keys : rows.map(row => row.key);
  const shownRows = keys.flatMap(key => rows.filter(row => row.key === key));
  const toOrder = typeof strategy === 'function' ? strategy() : null;

  const handlers = {
    onDragStart,
    onDragMove: ({ key, top }: { key: string; top: number }) => {
      const order = toOrder?.({
        activeIndex: keys.indexOf(key),
        activeKey: key,
        dimensions: { width: 0, height: rowHeight },
        position: { x: 0, y: top + rowHeight / 2 },
      });
      setMoved({ dataKeys, keys: order ?? keys });
    },
    onDragEnd: (params: SortableGridDragEndParams<Item>) => {
      onDragEnd?.({ ...params, indexToKey: params.indexToKey ?? keys });
    },
  };

  return (
    <View testID="sortable-list" {...handlers}>
      {shownRows.map(({ item, key }, index) => (
        <Fragment key={key}>{renderItem({ item, index })}</Fragment>
      ))}
    </View>
  );
}

function SortableHandleFake({ children }: PropsWithChildren): ReactElement {
  return <>{children}</>;
}

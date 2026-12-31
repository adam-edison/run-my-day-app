import { Fragment, type PropsWithChildren, type ReactElement, useState } from 'react';
import { View } from 'react-native';
import type { SortableGridDragEndParams, SortableGridProps } from 'react-native-sortables';

export default { Grid: SortableGridFake, Handle: SortableHandleFake };

function SortableGridFake<Item>({
  data,
  renderItem,
  keyExtractor,
  onDragStart,
  onDragEnd,
}: SortableGridProps<Item>): ReactElement {
  const rows = data.map((item, index) => ({ item, key: keyExtractor?.(item) ?? String(index) }));
  const dataKeys = rows.map(row => row.key).join();
  const [dropped, setDropped] = useState<{ dataKeys: string; keys: string[] } | null>(null);
  const keys = dropped?.dataKeys === dataKeys ? dropped.keys : rows.map(row => row.key);
  const shownRows = keys.flatMap(key => rows.filter(row => row.key === key));

  const handlers = {
    onDragStart,
    onDragEnd: (params: SortableGridDragEndParams<Item>) => {
      setDropped({ dataKeys, keys: params.indexToKey });
      onDragEnd?.(params);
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

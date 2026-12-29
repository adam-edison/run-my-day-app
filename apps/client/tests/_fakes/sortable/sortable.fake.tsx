import { Fragment, type PropsWithChildren, type ReactElement } from 'react';
import { View } from 'react-native';
import type { SortableGridProps } from 'react-native-sortables';

export default { Grid: SortableGridFake, Handle: SortableHandleFake };

function SortableGridFake<Item>({
  data,
  renderItem,
  keyExtractor,
  onDragStart,
  onDragEnd,
}: SortableGridProps<Item>): ReactElement {
  return (
    <View testID="sortable-list" {...{ onDragStart, onDragEnd }}>
      {data.map((item, index) => (
        <Fragment key={keyExtractor?.(item) ?? String(index)}>
          {renderItem({ item, index })}
        </Fragment>
      ))}
    </View>
  );
}

function SortableHandleFake({ children }: PropsWithChildren): ReactElement {
  return <>{children}</>;
}

import { Fragment, type PropsWithChildren, type ReactElement } from 'react';
import type { SortableGridProps } from 'react-native-sortables';

export default { Grid: SortableGridFake, Handle: SortableHandleFake };

function SortableGridFake<Item>({
  data,
  renderItem,
  keyExtractor,
}: SortableGridProps<Item>): ReactElement {
  return (
    <>
      {data.map((item, index) => (
        <Fragment key={keyExtractor?.(item) ?? String(index)}>
          {renderItem({ item, index })}
        </Fragment>
      ))}
    </>
  );
}

function SortableHandleFake({ children }: PropsWithChildren): ReactElement {
  return <>{children}</>;
}

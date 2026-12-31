import { type StepListRow, toStepListRows } from '@run-my-day/core/task-editor';
import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PageScrollContext } from '../../layout/page-scroll.context';
import { useRowDrag } from '../hooks/use-row-drag.hook';
import type { StepRowsProps } from '../step-list-row.domain';
import { StepListRowView } from './StepListRowView.component';

export function StepRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys, mode } = list;
  const pageScroll = useContext(PageScrollContext);
  const rows = toStepListRows({ groups, steps }, openGroupKeys);
  const drag = useRowDrag(rows, list);
  const { draggedKey } = drag;
  const shownList = { ...list, dropGroupKey: drag.dropGroupKey };

  return (
    <View style={{ minHeight: drag.heldHeight }} onLayout={drag.measureList}>
      <Sortable.Grid
        key={drag.refusedDropCount}
        activeItemScale={1}
        columns={1}
        rowGap={0}
        data={rows}
        keyExtractor={(row: StepListRow) => row.key}
        strategy={drag.strategy}
        customHandle
        dragActivationDelay={0}
        scrollableRef={pageScroll}
        sortEnabled={mode === 'editing'}
        renderItem={({ item }) =>
          isInDraggedGroup(item, draggedKey) ? (
            <View style={styles.hiddenRow} />
          ) : (
            <StepListRowView row={item} list={shownList} isDragging={draggedKey !== null} />
          )
        }
        onDragStart={drag.startRowDrag}
        onDragEnd={drag.endRowDrag}
      />
    </View>
  );
}

function isInDraggedGroup(row: StepListRow, draggedKey: string | null): boolean {
  const isOwnEnd = row.type === 'groupEnd' && row.groupKey === draggedKey;
  return isOwnEnd || (draggedKey !== null && row.outerGroupKeys.includes(draggedKey));
}

const styles = StyleSheet.create({
  hiddenRow: { height: 1 },
});

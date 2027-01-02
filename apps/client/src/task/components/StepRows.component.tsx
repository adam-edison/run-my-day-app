import { type StepListRow, toStepListRows } from '@run-my-day/core/task-editor';
import { useContext } from 'react';
import { View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PageScrollContext } from '../../layout/page-scroll.context';
import { useRowDrag } from '../hooks/use-row-drag.hook';
import type { StepRowsProps } from '../step-list-row.domain';
import { DraggableStepRow } from './DraggableStepRow.component';

export function StepRows({ list }: StepRowsProps) {
  const { groups, steps, openGroupKeys, mode } = list;
  const pageScroll = useContext(PageScrollContext);
  const rows = toStepListRows({ groups, steps }, openGroupKeys);
  const drag = useRowDrag(rows, list);
  const { dragged, hiddenKeys, minHeight, motion } = drag;
  const shownList = { ...list, dragged };

  return (
    <View style={{ minHeight }} onLayout={drag.measureList}>
      <Sortable.Grid
        key={drag.refusedDropCount}
        activeItemScale={1}
        inactiveItemOpacity={1}
        columns={1}
        rowGap={0}
        data={rows}
        keyExtractor={(row: StepListRow) => row.key}
        strategy={drag.strategy}
        customHandle
        overDrag="vertical"
        enableActiveItemSnap={false}
        activationAnimationDuration={500}
        dropAnimationDuration={0}
        dragActivationDelay={0}
        scrollableRef={pageScroll}
        sortEnabled={mode === 'editing'}
        renderItem={({ item }) => (
          <DraggableStepRow
            row={item}
            list={shownList}
            motion={motion}
            isHidden={hiddenKeys.includes(item.key)}
          />
        )}
        onDragStart={drag.startRowDrag}
        onDragEnd={drag.endRowDrag}
      />
    </View>
  );
}

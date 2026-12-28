import { type LabelRow, toLabelRows } from '@run-my-day/core/label';
import { useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import Sortable from 'react-native-sortables';

import { PageScrollContext } from '../../layout/page-scroll.context';
import { useLabelDrag } from '../hooks/use-label-drag.hook';
import { useLabelMoves } from '../hooks/use-label-moves.hook';
import { labelRowHeights, type LabelListProps } from '../label-row.domain';
import { LABEL_KIND_TEXTS, toLabelProblemText } from '../label.messages';
import { hiddenRowHeight } from '../label-spot.domain';
import { LabelTreeRow } from './LabelTreeRow.component';

export function LabelTree({
  kind,
  look,
  list,
  folds,
  manage,
  chosenId = null,
  onChoose,
  onRefused,
}: LabelListProps) {
  const pageScroll = useContext(PageScrollContext);
  const moves = useLabelMoves({
    labels: list.labels,
    refusedMoveCount: manage.refusedMoveCount,
    toRows: labels => toLabelRows({ labels, kind, collapsedIds: folds.collapsedIds }),
    onMove: request => manage.move(kind, request),
    onRefused: problem => {
      const text = toLabelProblemText(problem, kind);
      onRefused(text);
    },
    onOpen: folds.open,
  });
  const { rows, labels } = moves;
  const drag = useLabelDrag({
    rows,
    labels,
    rowHeight: labelRowHeights[look],
    onDrop: moves.dropAt,
  });

  return (
    <View
      role="list"
      aria-label={LABEL_KIND_TEXTS[kind].title}
      style={{ minHeight: drag.heldHeight }}
      onLayout={drag.measureList}
    >
      <Sortable.Grid
        key={`${moves.refusalCount}`}
        activeItemScale={1}
        inactiveItemOpacity={1}
        columns={1}
        rowGap={0}
        data={rows}
        keyExtractor={(row: LabelRow) => row.label.id}
        strategy={drag.strategy}
        customHandle
        overDrag="vertical"
        reorderTriggerOrigin="touch"
        dragActivationDelay={0}
        dragActivationFailOffset={Infinity}
        scrollableRef={pageScroll}
        renderItem={({ item, index }) =>
          drag.hiddenIds.includes(item.label.id) ? (
            <View style={styles.hiddenRow} />
          ) : (
            <LabelTreeRow
              row={item}
              index={index}
              look={look}
              level={toShownLevel(item, drag)}
              isHeld={item.label.id === drag.draggedId}
              isDropTarget={drag.spot !== null && drag.spot.intoId === item.label.id}
              settle={drag.settle}
              count={list.taskCounts[item.label.id] ?? 0}
              isChosen={item.label.id === chosenId}
              onChoose={onChoose}
              onToggleFold={folds.toggle}
              onMoveByKeys={moves.moveByKeys}
              onEdit={manage.openEdit}
              onDelete={manage.openDelete}
            />
          )
        }
        onDragStart={drag.startDrag}
        onDragEnd={drag.endDrag}
      />
    </View>
  );
}

function toShownLevel(
  { label, level }: LabelRow,
  { draggedId, spot }: ReturnType<typeof useLabelDrag>
): number {
  return label.id === draggedId && spot !== null ? spot.level : level;
}

const styles = StyleSheet.create({ hiddenRow: { height: hiddenRowHeight } });

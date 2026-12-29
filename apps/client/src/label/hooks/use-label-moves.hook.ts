import { moveLabel, toLabelMove } from '@run-my-day/core/label';
import { useState } from 'react';

import type { LabelDropContext, LabelMoves, LabelMovesInput, LabelsMoved } from '../label.domain';
import { toDeepestLevel, toOtherRows, toSpotRows } from '../label-rows.helpers';
import type { LabelSpot } from '../label-spot.domain';
import { toSpotBetween } from '../label-spot.helpers';

export function useLabelMoves({
  labels,
  refusedMoveCount,
  toRows,
  onMove,
  onRefused,
  onOpen,
}: LabelMovesInput): LabelMoves {
  const [moved, setMoved] = useState<LabelsMoved | null>(null);
  const [refusalCount, setRefusalCount] = useState(0);
  const isShown = moved?.from === labels && moved.refusedMoveCount === refusedMoveCount;
  const shownLabels = isShown ? moved.to : labels;
  const rows = toRows(shownLabels);
  const context: LabelDropContext = {
    rows,
    labels: shownLabels,
    onMove,
    onOpen,
    onMoved: to => setMoved({ from: labels, to, refusedMoveCount }),
    onRefused: problem => {
      setRefusalCount(count => count + 1);
      onRefused(problem);
    },
  };

  return {
    rows,
    labels: shownLabels,
    refusalCount,
    dropAt: (id, spot) => dropLabel(context, id, spot),
    moveByKeys(id, { rows: rowOffset, levels }): void {
      const row = rows.find(({ label }) => label.id === id);

      if (row === undefined) {
        return;
      }

      const others = toSpotRows(rows, shownLabels, id);
      const deepestLevel = toDeepestLevel(shownLabels, row.label);
      const place = Math.max(0, rows.indexOf(row) + rowOffset);
      const index = Math.min(others.length, place);
      const held = { index, level: row.level, deepestLevel };
      const spot = toSpotBetween(held, others, row.level + levels);
      dropLabel(context, id, spot);
    },
  };
}

function dropLabel(
  { rows, labels, onMove, onMoved, onRefused, onOpen }: LabelDropContext,
  id: string,
  spot: LabelSpot
): void {
  if (spot.isTooDeep) {
    onRefused('tooDeep');
    return;
  }

  const others = toOtherRows(rows, labels, id);
  const request = toLabelMove(others, { id, ...spot });
  const result = moveLabel(labels, request, 'refuse');

  if (result.type === 'refused') {
    onRefused(result.refusal);
    return;
  }

  if (request.parentId !== null) {
    onOpen(request.parentId);
  }

  const before = JSON.stringify(labels);
  const after = JSON.stringify(result.labels);

  if (before !== after) {
    onMoved(result.labels);
    onMove(request);
  }
}

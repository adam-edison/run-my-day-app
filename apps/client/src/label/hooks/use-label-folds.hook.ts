import { type Label, toLabelRows } from '@run-my-day/core/label';
import { useState } from 'react';

import type { LabelFolds } from '../label.domain';

export function useLabelFolds(labels: Label[]): LabelFolds {
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const everyRow = toLabelRows({ labels, kind: 'tag', collapsedIds: [] });
  const parentIds = everyRow.filter(row => row.hasNested).map(row => row.label.id);
  const isAnyOpen = parentIds.some(id => !collapsedIds.includes(id));

  return {
    collapsedIds,
    allSwitch: toAllSwitch(parentIds.length > 0, isAnyOpen),
    toggle: id =>
      setCollapsedIds(ids => (ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])),
    open: id => setCollapsedIds(ids => ids.filter(item => item !== id)),
    switchAll: () => setCollapsedIds(isAnyOpen ? parentIds : []),
  };
}

function toAllSwitch(hasParents: boolean, isAnyOpen: boolean): LabelFolds['allSwitch'] {
  if (!hasParents) {
    return 'none';
  }

  return isAnyOpen ? 'collapse' : 'expand';
}

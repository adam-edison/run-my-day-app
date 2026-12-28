import { assertEvent } from 'xstate';

import type { Label } from '../label/label.domain';
import { withReplacedFilterLabels } from '../label/label-references.helpers';
import type { BuiltInTaskView } from './built-in-task-views.domain';
import type { TaskViewPickerContext, TaskViewPickerPieceInput } from './task-view-picker.domain';

const propertyByKind = { category: 'category', tag: 'tags' } as const;

export function toLabelView({ id, kind, name }: Label): BuiltInTaskView {
  const property = propertyByKind[kind];
  return {
    id,
    name,
    filter: {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property, operator: 'isAnyOf', value: [id] }],
    },
    sorts: [],
  };
}

export function toLoadedLabels({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'labelsLoaded');
  const { labels } = event;
  const removedIds = context.labels
    .map(({ id }) => id)
    .filter(id => !labels.some(label => label.id === id));
  const isViewRemoved = removedIds.some(id => id === context.chosenViewId);
  return isViewRemoved
    ? { labels, chosenViewId: null, draft: null, openedQuery: null }
    : { labels, draft: toKeptDraft(context, removedIds) };
}

function toKeptDraft({ draft }: TaskViewPickerContext, removedIds: string[]) {
  const replacements = removedIds.map(id => ({ id, newId: null }));
  return draft === null
    ? null
    : { ...draft, filter: withReplacedFilterLabels(draft.filter, replacements) };
}

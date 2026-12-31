import { assertEvent } from 'xstate';

import { toEditedSorts } from '../list-query/sort-edits.helpers';
import { toEditedFilter } from '../task-view-builder/filter-edits.helpers';
import { toDraftQuery } from './picked-tasks.helpers';
import type { TaskViewPickerPieceInput } from './task-view-picker.domain';

export function toFilterEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'filterEdited');
  const query = toDraftQuery(context);
  const filter = toEditedFilter(query.filter, event.edit);
  return { draft: { ...query, filter } };
}

export function toSortsEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'sortsEdited');
  const query = toDraftQuery(context);
  const sorts = toEditedSorts(query.sorts, event.edit);
  return { draft: { ...query, sorts } };
}

export function toLimitEdit({ context, event }: TaskViewPickerPieceInput) {
  assertEvent(event, 'limitEdited');
  const query = toDraftQuery(context);
  return { draft: { ...query, limit: event.limit } };
}

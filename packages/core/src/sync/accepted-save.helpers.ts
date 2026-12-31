import { hasItemChanges, isSameValue } from '../change/item-changes.helpers';
import type { EntryListChanges, Identified } from '../change/item-changes.domain';
import {
  withoutFields,
  withoutNewerItemChanges,
  withoutNewerOrder,
} from '../change/superseded-item-changes.helpers';
import { hasTagChanges } from '../label/label-references.helpers';
import type { TagChanges } from '../label/label.domain';
import type { StepChanges } from '../task/step-changes.domain';
import { hasStepChanges } from '../task/step-changes.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import { findRefusedEntryIds, toItemId } from './refused-entries.helpers';
import type {
  Acceptance,
  EntryListSave,
  ListSave,
  OutboxChange,
  OutboxEntry,
  StoredOutboxEntry,
  TaskSave,
} from './sync.domain';

const replacedWholeTypes: OutboxChange['type'][] = [
  'moveToNextDate',
  'updateTaskView',
  'renameTaskView',
  'saveManualOrder',
  'saveAnnouncementSettings',
];

const listSaveTypes: ListSave['type'][] = ['updateRoutine', 'updatePlaylist', 'updateBlock'];

const saveDetails = [
  'id',
  'editEventId',
  'changeId',
  'undoRepeatRemoval',
  'postponeChange',
  'isExtra',
];

const dueFields = ['due', 'postponeChange'];

const stepFields = ['groups', 'steps', 'stepChanges'];

const entryFields = ['entries', 'entryChanges'];

export function toAcceptance(entries: StoredOutboxEntry[], accepted: OutboxEntry): Acceptance {
  const acceptedIndex = entries.findIndex(entry => entry.id === accepted.id);
  const refused = entries.filter(
    (entry, index) => index < acceptedIndex && isRefusedSaveLike(entry, accepted)
  );
  const outcomes = refused.map(({ id, change }) => {
    const left = toChangesLeft(change, accepted.change);
    return { id, left, shortened: left.filter(kept => !isSameValue(kept, change)) };
  });
  const emptied = outcomes.filter(({ left }) => left.length === 0);
  const removedIds = [accepted.id, ...emptied.map(({ id }) => id)];
  const itemId = toItemId(accepted);
  const refusedIds = findRefusedEntryIds(entries, itemId);
  return {
    removedIds,
    shortened: outcomes.flatMap(({ id, shortened }) => shortened.map(change => ({ id, change }))),
    requeuedIds: refusedIds.filter(id => !removedIds.includes(id)),
  };
}

function isRefusedSaveLike(entry: StoredOutboxEntry, accepted: OutboxEntry): boolean {
  const isSameSave = entry.change.type === accepted.change.type;
  const isSameDue = isDueChange(entry.change) && isDueChange(accepted.change);
  const isAlike = isSameSave || isSameDue;
  return entry.refusal !== null && isAlike && toItemId(entry) === toItemId(accepted);
}

function isDueChange(change: OutboxChange): boolean {
  const isSavedDue = change.type === 'updateTask' && change.request.due !== undefined;
  return isSavedDue || change.type === 'moveToNextDate';
}

function toChangesLeft(refused: OutboxChange, accepted: OutboxChange): OutboxChange[] {
  if (refused.type === 'updateTask') {
    return toTaskSavesLeft(refused, accepted);
  }

  if (isListSave(refused) && isListSave(accepted)) {
    const request = toListFieldsLeft(refused.request, accepted.request);
    return hasSavedFields(request) ? [{ ...refused, request } as ListSave] : [];
  }

  if (refused.type === 'saveDefaultSound' && accepted.type === 'saveDefaultSound') {
    const isSameField = 'sound' in refused.request === 'sound' in accepted.request;
    return isSameField ? [] : [refused];
  }

  return replacedWholeTypes.includes(refused.type) ? [] : [refused];
}

function toTaskSavesLeft(refused: TaskSave, accepted: OutboxChange): TaskSave[] {
  const request =
    accepted.type === 'updateTask'
      ? toTaskFieldsLeft(refused.request, accepted.request)
      : withoutFields(refused.request, dueFields);
  return hasSavedFields(request) ? [{ ...refused, request }] : [];
}

function toTaskFieldsLeft(
  refused: UpdateTaskRequest,
  accepted: UpdateTaskRequest
): UpdateTaskRequest {
  const fields = listReplacedFields(accepted, stepFields);
  const replacedFields = fields.includes('due') ? [...fields, ...dueFields] : fields;
  const tagChanges = toTagChangesLeft(refused.tagChanges, accepted.tagChanges);
  const left = { ...withoutFields(refused, [...replacedFields, 'tagChanges']), ...tagChanges };

  if (refused.stepChanges === undefined || accepted.stepChanges === undefined) {
    return left;
  }

  const stepChanges = toStepChangesLeft(refused.stepChanges, accepted.stepChanges);
  return hasStepChanges(stepChanges) ? { ...left, stepChanges } : left;
}

function toTagChangesLeft(
  refused: TagChanges | undefined,
  accepted: TagChanges = { addedIds: [], removedIds: [] }
): Pick<UpdateTaskRequest, 'tagChanges'> {
  const settledIds = [...accepted.addedIds, ...accepted.removedIds];
  const addedIds = refused?.addedIds.filter(id => !settledIds.includes(id)) ?? [];
  const removedIds = refused?.removedIds.filter(id => !settledIds.includes(id)) ?? [];
  const tagChanges = { addedIds, removedIds };
  return hasTagChanges(tagChanges) ? { tagChanges } : {};
}

function isListSave(change: OutboxChange): change is ListSave {
  return listSaveTypes.some(type => type === change.type);
}

function toListFieldsLeft(
  refused: EntryListSave<Identified>,
  accepted: EntryListSave<Identified>
): EntryListSave<Identified> {
  const replacedFields = listReplacedFields(accepted, entryFields);
  const left = withoutFields(refused, replacedFields);

  if (refused.entryChanges === undefined || accepted.entryChanges === undefined) {
    return left;
  }

  const entryChanges = toEntryChangesLeft(refused.entryChanges, accepted.entryChanges);
  const hasEntries = hasItemChanges({ ...entryChanges, changed: [] });
  return hasEntries || entryChanges.order !== undefined ? { ...left, entryChanges } : left;
}

function toStepChangesLeft(refused: StepChanges, accepted: StepChanges): StepChanges {
  const groups = withoutNewerItemChanges(refused.groups, accepted.groups);
  const steps = withoutNewerItemChanges(refused.steps, accepted.steps);
  const hasAddedItems = groups.added.length + steps.added.length > 0;
  const order = withoutNewerOrder({ older: refused.order, newer: accepted.order, hasAddedItems });
  return { groups, steps, ...order };
}

function toEntryChangesLeft(
  refused: EntryListChanges<Identified>,
  accepted: EntryListChanges<Identified>
): EntryListChanges<Identified> {
  const older = { ...refused, changed: [] };
  const newer = { ...accepted, changed: [] };
  const { added, deletedIds } = withoutNewerItemChanges(older, newer);
  const hasAddedItems = added.length > 0;
  const order = withoutNewerOrder({ older: refused.order, newer: accepted.order, hasAddedItems });
  return { added, deletedIds, ...order };
}

function listReplacedFields(accepted: object, listFields: string[]): string[] {
  const fields = Object.keys(accepted).filter(field => !saveDetails.includes(field));
  return fields.some(field => listFields.includes(field)) ? [...fields, ...listFields] : fields;
}

function hasSavedFields(request: object): boolean {
  return Object.keys(request).some(field => !saveDetails.includes(field));
}

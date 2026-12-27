import { hasItemChanges, isSameValue } from '../change/item-changes.helpers';
import {
  withoutFields,
  withoutNewerItemChanges,
  withoutNewerOrder,
} from '../change/superseded-item-changes.helpers';
import type { EntryChanges, UpdateRoutineRequest } from '../routine/routine.domain';
import type { StepChanges } from '../task/step-changes.domain';
import { hasStepChanges } from '../task/step-changes.helpers';
import type { UpdateTaskRequest } from '../task/task-request.domain';
import { findRefusedEntryIds, toItemId } from './refused-entries.helpers';
import type { Acceptance, OutboxChange, OutboxEntry, StoredOutboxEntry } from './sync.domain';

const taskViewSaveTypes: OutboxChange['type'][] = [
  'updateTaskView',
  'renameTaskView',
  'saveManualOrder',
];

const saveDetails = ['id', 'editEventId', 'changeId', 'undoRepeatRemoval', 'postponeChange'];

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
  return entry.refusal !== null && isSameSave && toItemId(entry) === toItemId(accepted);
}

function toChangesLeft(refused: OutboxChange, accepted: OutboxChange): OutboxChange[] {
  if (refused.type === 'updateTask' && accepted.type === 'updateTask') {
    const request = toTaskFieldsLeft(refused.request, accepted.request);
    return hasSavedFields(request) ? [{ ...refused, request }] : [];
  }

  if (refused.type === 'updateRoutine' && accepted.type === 'updateRoutine') {
    const request = toRoutineFieldsLeft(refused.request, accepted.request);
    return hasSavedFields(request) ? [{ ...refused, request }] : [];
  }

  return taskViewSaveTypes.includes(refused.type) ? [] : [refused];
}

function toTaskFieldsLeft(
  refused: UpdateTaskRequest,
  accepted: UpdateTaskRequest
): UpdateTaskRequest {
  const fields = listReplacedFields(accepted, stepFields);
  const replacedFields = fields.includes('due') ? [...fields, 'postponeChange'] : fields;
  const left = withoutFields(refused, replacedFields);

  if (refused.stepChanges === undefined || accepted.stepChanges === undefined) {
    return left;
  }

  const stepChanges = toStepChangesLeft(refused.stepChanges, accepted.stepChanges);
  return hasStepChanges(stepChanges) ? { ...left, stepChanges } : left;
}

function toRoutineFieldsLeft(
  refused: UpdateRoutineRequest,
  accepted: UpdateRoutineRequest
): UpdateRoutineRequest {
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

function toEntryChangesLeft(refused: EntryChanges, accepted: EntryChanges): EntryChanges {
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

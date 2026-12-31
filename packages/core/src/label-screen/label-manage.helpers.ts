import { assertEvent } from 'xstate';

import { withoutAddedText } from '../name-capture/name-capture.helpers';
import { fromAttempt } from '../screen/attempt.helpers';
import type {
  LabelChange,
  LabelChangeApiInterface,
  LabelDraft,
  LabelManageEvent,
  LabelManagePieceInput,
} from './label-screen.domain';

export function toOpenedDraft({ event }: LabelManagePieceInput) {
  assertEvent(event, 'draftOpened');
  return { draft: event.draft, draftProblem: null };
}

export function toRequestedDraft({ event }: LabelManagePieceInput) {
  assertEvent(event, 'createRequested');
  return { draft: event.draft, nextColor: null };
}

export function toChangedDraft({ context, event }: LabelManagePieceInput) {
  assertEvent(event, 'draftChanged');
  const draft = context.draft === null ? null : { ...context.draft, ...event.changes };
  return { draft, draftProblem: null };
}

export function toOpenedDelete({ event }: LabelManagePieceInput) {
  assertEvent(event, 'deleteOpened');
  return { deletedLabel: event.label, deleteProblem: null };
}

export function toSaveChange({ context: { draft } }: LabelManagePieceInput) {
  return { change: draft === null ? null : { type: 'save' as const, draft }, draftProblem: null };
}

export function toNextColor({ event }: LabelManagePieceInput) {
  assertEvent(event, 'saveRequested');
  return { nextColor: event.nextColor };
}

export function toNextDraft({ context: { draft, change, nextColor } }: LabelManagePieceInput) {
  if (draft === null || nextColor === null || change?.type !== 'save') {
    return { draft: null, draftProblem: null };
  }

  const name = withoutAddedText(draft.name, change.draft.name);
  return { draft: { ...draft, name, color: nextColor }, draftProblem: null };
}

export function toMoveChange({ event }: LabelManagePieceInput) {
  assertEvent(event, 'moveRequested');
  const { kind, request } = event;
  return { change: { type: 'move' as const, kind, request } };
}

export function toDeleteChange({ context: { deletedLabel } }: LabelManagePieceInput) {
  const change = deletedLabel === null ? null : { type: 'delete' as const, label: deletedLabel };
  return { change, deleteProblem: null };
}

export function createLabelChangeRequest(labelApi: LabelChangeApiInterface) {
  return fromAttempt<LabelManageEvent, LabelChange | null>(async (change, signal) => {
    try {
      return change === null
        ? { type: 'changeRefused', problem: 'unconfirmed' }
        : await sendChange(labelApi, change, signal);
    } catch {
      return { type: 'changeRefused', problem: 'unconfirmed' };
    }
  });
}

async function sendChange(
  labelApi: LabelChangeApiInterface,
  change: LabelChange,
  signal: AbortSignal
): Promise<LabelManageEvent> {
  if (change.type === 'save') {
    const result = await saveDraft(labelApi, change.draft, signal);
    return result.type === 'saved'
      ? { type: 'labelSaved', label: result.label }
      : { type: 'changeRefused', problem: result.rejection };
  }

  if (change.type === 'move') {
    const result = await labelApi.moveLabel(change.request, signal);
    return result.type === 'saved'
      ? { type: 'labelMoved' }
      : { type: 'changeRefused', problem: result.rejection };
  }

  const result = await labelApi.deleteLabel({ id: change.label.id }, signal);
  return result.type === 'deleted'
    ? { type: 'labelDeleted' }
    : { type: 'changeRefused', problem: result.rejection };
}

function saveDraft(labelApi: LabelChangeApiInterface, draft: LabelDraft, signal: AbortSignal) {
  const { id, kind, name, color } = draft;
  return id === null
    ? labelApi.createLabel({ kind, name, color, parentId: null }, signal)
    : labelApi.updateLabel({ id, name, color }, signal);
}

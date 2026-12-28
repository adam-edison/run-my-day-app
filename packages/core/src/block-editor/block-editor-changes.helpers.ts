import { assertEvent } from 'xstate';

import { moveKeyedDraft, removeKeyedDrafts } from '../editor/keyed-draft.helpers';
import { mergeBlockDrafts } from './block-draft.helpers';
import type {
  BlockDraft,
  BlockEditorContext,
  BlockEditorEvent,
  BlockEditorPieceInput,
} from './block-editor.domain';

export function toNameChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'nameChanged');
  const { draft } = context;
  const named = { ...draft, name: event.name };
  return { type: 'draftChanged', draft: named, timing: 'typed', previous: draft };
}

export function toRestoredChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'draftRestored');
  const draft = mergeBlockDrafts(event.saved, event.draft, context.draft);
  return { type: 'draftChanged', draft, timing: 'tapped', previous: null };
}

export function toSettingsChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'settingsChanged');
  return toTappedChange(context, event.settings);
}

export function toAddedEntryChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'entryAdded');
  const { key, content } = event;
  return toTappedChange(context, { entries: [...context.draft.entries, { key, ...content }] });
}

export function toLimitChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'limitChanged');
  const { key, limit } = event;
  const entries = context.draft.entries.map(entry =>
    entry.key === key && 'limit' in entry ? { ...entry, limit } : entry
  );
  return toTappedChange(context, { entries });
}

export function toRemovalChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'entryRemoved');
  const entries = removeKeyedDrafts(context.draft.entries, [event.key]);
  return toTappedChange(context, { entries });
}

export function toMoveChange({ context, event }: BlockEditorPieceInput): BlockEditorEvent {
  assertEvent(event, 'entryMoved');
  const entries = moveKeyedDraft(context.draft.entries, event.key, event.toIndex);
  return toTappedChange(context, { entries });
}

function toTappedChange(
  { draft }: BlockEditorContext,
  fields: Partial<BlockDraft>
): BlockEditorEvent {
  const changed = { ...draft, ...fields };
  return { type: 'draftChanged', draft: changed, timing: 'tapped', previous: draft };
}

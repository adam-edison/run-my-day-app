import { assertEvent } from 'xstate';

import { moveKeyedDraft, removeKeyedDrafts, toggleKey } from '../editor/keyed-draft.helpers';
import { mergePlaylistDrafts } from './playlist-editor-merge.helpers';
import type {
  PlaylistEditorContext,
  PlaylistEditorEvent,
  PlaylistEditorPieceInput,
  PlaylistEntryDraft,
} from './playlist-editor.domain';

export function toNameChange({ context, event }: PlaylistEditorPieceInput): PlaylistEditorEvent {
  assertEvent(event, 'nameChanged');
  const draft = { ...context.draft, name: event.name };
  return { type: 'draftChanged', draft, timing: 'typed' };
}

export function toOrderChange({ context, event }: PlaylistEditorPieceInput): PlaylistEditorEvent {
  assertEvent(event, 'orderChosen');
  const draft = { ...context.draft, order: event.order };
  return { type: 'draftChanged', draft, timing: 'tapped' };
}

export function toRestoredChange({
  context,
  event,
}: PlaylistEditorPieceInput): PlaylistEditorEvent {
  assertEvent(event, 'draftRestored');
  const draft = mergePlaylistDrafts(event.saved, event.draft, context.draft);
  return { type: 'draftChanged', draft, timing: 'tapped' };
}

export function toAddedTrackChange({
  context,
  event,
}: PlaylistEditorPieceInput): PlaylistEditorEvent {
  assertEvent(event, 'trackAdded');
  const { key, track } = event;
  return toEntriesEvent(context, [...context.draft.entries, { key, track }]);
}

export function toMoveChange({ context, event }: PlaylistEditorPieceInput): PlaylistEditorEvent {
  assertEvent(event, 'entryMoved');
  const entries = moveKeyedDraft(context.draft.entries, event.key, event.toIndex);
  return toEntriesEvent(context, entries);
}

export function toRemovalChange({ context }: PlaylistEditorPieceInput): PlaylistEditorEvent {
  const entries = removeKeyedDrafts(context.draft.entries, context.selectedKeys);
  return toEntriesEvent(context, entries);
}

export function toToggledSelection({ context, event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'entryToggled');
  return { selectedKeys: toggleKey(context.selectedKeys, event.key) };
}

export function toAllSelected({ context }: PlaylistEditorPieceInput) {
  return { selectedKeys: context.draft.entries.map(entry => entry.key) };
}

function toEntriesEvent(
  context: PlaylistEditorContext,
  entries: PlaylistEntryDraft[]
): PlaylistEditorEvent {
  return { type: 'draftChanged', draft: { ...context.draft, entries }, timing: 'tapped' };
}

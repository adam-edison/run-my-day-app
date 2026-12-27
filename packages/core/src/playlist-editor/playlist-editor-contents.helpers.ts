import { assertEvent } from 'xstate';

import { settleSentDraft } from '../editor/draft-rebase.helpers';
import { rebaseListDrafts, toListSaveRequest } from '../editor/list-draft-changes.helpers';
import {
  type Playlist,
  type PlaylistIdRequest,
  playlistNameSchema,
  type UpdatePlaylistRequest,
} from '../playlist/playlist.domain';
import type {
  PlaylistDraft,
  PlaylistEditorPieceInput,
  PlaylistEntryDraft,
} from './playlist-editor.domain';

export function readPlaylistIdRequest({ context }: PlaylistEditorPieceInput): PlaylistIdRequest {
  return { id: context.playlistId };
}

export function isNameInvalid({ name }: PlaylistDraft): boolean {
  return !playlistNameSchema.safeParse(name).success;
}

export function toLoadedContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'loaded');
  const draft = toPlaylistDraft(event.playlist);
  return { draft, savedDraft: draft, isArchived: event.playlist.isArchived };
}

export function toDraftContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'draftChanged');
  const { draft } = event;
  const nameContents = toNameContents(draft);
  return { draft, ...nameContents, rejection: null, unconfirmedChange: null, retryCount: 0 };
}

export function toRefusalContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused', 'archiveRefused']);
  const { rejection } = event;
  return event.type === 'saveRefused' ? { rejection, sentDraft: null } : { rejection };
}

export function toFinishedContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'archiveSaved');
  return { isArchived: event.change === 'archive', finishedChange: event.change };
}

export function toUnconfirmedContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'archiveUnconfirmed');
  return { unconfirmedChange: event.change };
}

export function toSaveRequest({ context }: PlaylistEditorPieceInput): UpdatePlaylistRequest {
  return toListSaveRequest(context.playlistId, context, toPlaylistEntry);
}

export function toSavedContents({ context, event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'saved');
  const { heldPlaylist } = context;
  const saved = toPlaylistDraft(event.playlist);
  const rebased = heldPlaylist === null ? rebaseListDrafts(context, saved) : context;
  return {
    ...settleSentDraft(rebased),
    heldPlaylist: heldPlaylist === null ? null : event.playlist,
    retryCount: 0,
    rejection: null,
  };
}

export function toRefreshedContents({ context, event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  const { playlist } = event;
  const saved = toPlaylistDraft(playlist);
  const drafts = rebaseListDrafts(context, saved);
  const nameContents = toNameContents(drafts.draft);
  return { ...drafts, ...nameContents, isArchived: playlist.isArchived, heldPlaylist: null };
}

export function toHeldContents({ event }: PlaylistEditorPieceInput) {
  assertEvent(event, 'itemRefreshed');
  return { heldPlaylist: event.playlist };
}

export function toHeldRefreshEvent({ context }: PlaylistEditorPieceInput) {
  if (context.heldPlaylist === null) {
    throw new Error('Only a refresh that waited can be shown.');
  }

  return { type: 'itemRefreshed' as const, playlist: context.heldPlaylist };
}

function toNameContents({ name }: PlaylistDraft) {
  const parsed = playlistNameSchema.safeParse(name);
  return { nameError: parsed.error?.issues[0]?.message ?? null };
}

function toPlaylistDraft({ name, entries }: Playlist): PlaylistDraft {
  return { name, entries: entries.map(({ id, track }) => ({ key: id, track })) };
}

function toPlaylistEntry({ key, track }: PlaylistEntryDraft) {
  return { id: key, track };
}

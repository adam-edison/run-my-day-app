import { rebaseDrafts } from '../editor/draft-rebase.helpers';
import type { EditorDrafts } from '../editor/editor.domain';
import {
  hasUnsentListChange,
  mergeListDrafts,
  toListSaveRequest,
  withTypedName,
} from '../editor/list-draft-changes.helpers';
import type { UpdatePlaylistRequest } from '../playlist/playlist.domain';
import type { PlaylistDraft, PlaylistEntryDraft } from './playlist-editor.domain';

export function mergePlaylistDrafts(
  base: PlaylistDraft,
  own: PlaylistDraft,
  latest: PlaylistDraft
): PlaylistDraft {
  const list = mergeListDrafts(base, own, latest);
  return { ...list, order: own.order === base.order ? latest.order : own.order };
}

export function rebasePlaylistDrafts(
  drafts: EditorDrafts<PlaylistDraft>,
  saved: PlaylistDraft
): EditorDrafts<PlaylistDraft> {
  const latest = withTypedName(saved, drafts.savedDraft);
  return rebaseDrafts(drafts, latest, mergePlaylistDrafts);
}

export function hasUnsentPlaylistChange(drafts: EditorDrafts<PlaylistDraft>): boolean {
  return hasUnsentListChange(drafts) || drafts.draft.order !== drafts.savedDraft.order;
}

export function toPlaylistSaveRequest(
  id: string,
  drafts: EditorDrafts<PlaylistDraft>
): UpdatePlaylistRequest {
  const request = toListSaveRequest(id, drafts, toPlaylistEntry);
  const { order } = drafts.sentDraft ?? drafts.draft;
  return order === drafts.savedDraft.order ? request : { ...request, order };
}

function toPlaylistEntry({ key, track }: PlaylistEntryDraft) {
  return { id: key, track };
}

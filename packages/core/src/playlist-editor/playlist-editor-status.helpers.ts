import { findSaveStatus } from '../editor/save-status.helpers';
import type { PlaylistEditorSnapshot } from './playlist-editor-actor.domain';
import type { PlaylistEditorPhase, PlaylistEditorState } from './playlist-editor.domain';

const dialogPhases = ['confirmingLeave', 'archiving', 'restoring'] as const;

export function toPlaylistEditorState(snapshot: PlaylistEditorSnapshot): PlaylistEditorState {
  const { draft, nameError, isArchived, rejection } = snapshot.context;
  const { unconfirmedChange, finishedChange, selectedKeys } = snapshot.context;
  const phase = toPhase(snapshot);
  const saveStatus = findSaveStatus(state => snapshot.matches({ open: { autosave: state } }));
  return {
    ...draft,
    phase,
    saveStatus,
    isSelecting: snapshot.matches({ open: { entries: 'selecting' } }) && !isArchived,
    isLeaveBlocked: phase !== 'done' && saveStatus !== 'saved',
    nameError,
    isArchived,
    rejection,
    unconfirmedChange,
    finishedChange,
    selectedKeys,
  };
}

function toPhase(snapshot: PlaylistEditorSnapshot): PlaylistEditorPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  const dialogPhase = dialogPhases.find(phase => snapshot.matches({ open: { dialog: phase } }));
  return dialogPhase ?? 'ready';
}

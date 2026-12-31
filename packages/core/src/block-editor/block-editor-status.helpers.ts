import type { EditorPhase } from '../editor/editor.domain';
import { findSaveStatus } from '../editor/save-status.helpers';
import type { BlockEditorSnapshot } from './block-editor-actor.domain';
import type { BlockEditorState } from './block-editor.domain';

const dialogPhases = ['confirmingLeave', 'confirmingArchive', 'archiving', 'restoring'] as const;

export function toBlockEditorState(snapshot: BlockEditorSnapshot): BlockEditorState {
  const { draft, nameError, isArchived, problem, undoEntries, redoEntries } = snapshot.context;
  const { unconfirmedChange, finishedChange } = snapshot.context;
  const phase = toPhase(snapshot);
  const saveStatus = findSaveStatus(state => snapshot.matches({ open: { autosave: state } }));
  const isEditable = phase === 'ready' && !isArchived;
  return {
    ...draft,
    phase,
    saveStatus,
    isLeaveBlocked: phase !== 'done' && saveStatus !== 'saved',
    canUndo: isEditable && undoEntries.length > 0,
    canRedo: isEditable && redoEntries.length > 0,
    nameError,
    isArchived,
    problem,
    unconfirmedChange,
    finishedChange,
  };
}

function toPhase(snapshot: BlockEditorSnapshot): EditorPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  const dialogPhase = dialogPhases.find(phase => snapshot.matches({ open: { dialog: phase } }));
  return dialogPhase ?? 'ready';
}

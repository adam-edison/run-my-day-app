import type { TaskEditorSnapshot } from './task-editor-actor.domain';
import type {
  CompletionPhase,
  SaveStatus,
  StepMode,
  TaskEditorPhase,
  TaskEditorStatus,
} from './task-editor.domain';

const dialogPhases = ['confirmingLeave', 'confirmingDelete', 'deleting'] as const;

const stepModes: StepMode[] = ['editing', 'dragging', 'selecting'];

const completionPhases: CompletionPhase[] = ['moving', 'moved'];

const saveStatuses = [
  ['waiting', 'saving'],
  ['saving', 'saving'],
  ['resuming', 'saving'],
  ['invalid', 'invalid'],
  ['retrying', 'retrying'],
  ['refused', 'refused'],
] as const;

export function toTaskEditorStatus(snapshot: TaskEditorSnapshot): TaskEditorStatus {
  const phase = toPhase(snapshot);
  const saveStatus = toSaveStatus(snapshot);
  const stepMode = toStepMode(snapshot);
  const isLeaveBlocked = phase !== 'done' && saveStatus !== 'saved';
  const canUndo = snapshot.can({ type: 'undoRequested' });
  const canRedo = snapshot.can({ type: 'redoRequested' });
  const isSavingProgress = !snapshot.matches({ open: { progress: 'idle' } });
  const completionPhase = toCompletionPhase(snapshot);
  return {
    phase,
    stepMode,
    saveStatus,
    isLeaveBlocked,
    canUndo,
    canRedo,
    isSavingProgress,
    completionPhase,
  };
}

function toCompletionPhase(snapshot: TaskEditorSnapshot): CompletionPhase {
  const match = completionPhases.find(phase => snapshot.matches({ open: { completion: phase } }));
  return match ?? 'hidden';
}

function toPhase(snapshot: TaskEditorSnapshot): TaskEditorPhase {
  if (typeof snapshot.value === 'string') {
    return snapshot.value;
  }

  const dialogPhase = dialogPhases.find(phase => snapshot.matches({ open: { dialog: phase } }));
  return dialogPhase ?? 'ready';
}

function toStepMode(snapshot: TaskEditorSnapshot): StepMode {
  const stepMode = stepModes.find(mode => snapshot.matches({ open: { steps: mode } }));
  return stepMode ?? 'editing';
}

function toSaveStatus(snapshot: TaskEditorSnapshot): SaveStatus {
  const match = saveStatuses.find(([state]) => snapshot.matches({ open: { autosave: state } }));
  return match?.[1] ?? 'saved';
}

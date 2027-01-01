import type {
  Block,
  BlockApiInterface,
  BlockRejection,
  ChosenBlockAnnouncements,
} from '../block/block.domain';
import type { ArchivableEditorEvent, EditorDrafts, EditorPhase } from '../editor/editor.domain';
import type { ListDraft, ListDraftChange } from '../editor/list-draft.domain';
import type { SaveStatus, SaveTiming } from '../task-editor/task-editor.domain';

export type BlockEntryContent = { routineId: string } | { taskViewId: string };

export type BlockEntryDraft = BlockEntryContent & { key: string };

export interface BlockSettings extends ChosenBlockAnnouncements {
  bufferMinutes: number;
  isRepeating: boolean;
}

export type BlockDraft = ListDraft<BlockEntryDraft> & BlockSettings;

export type BlockDraftChange = ListDraftChange<BlockEntryDraft> & Partial<BlockSettings>;

interface KeptBlockDraft {
  saved: BlockDraft;
  draft: BlockDraft;
}

interface BlockHistoryEntry {
  undo: BlockDraftChange;
  redo: BlockDraftChange;
}

export type BlockEditorApiInterface = Omit<BlockApiInterface, 'listBlocks' | 'createBlock'>;

export type BlockArchiveChange = 'archive' | 'restore';

export interface BlockProblem {
  rejection: BlockRejection;
  takenName?: string;
}

export interface BlockEditorContext extends EditorDrafts<BlockDraft> {
  blockId: string;
  heldBlock: Block | null;
  nameError: string | null;
  isArchived: boolean;
  problem: BlockProblem | null;
  unconfirmedChange: BlockArchiveChange | null;
  finishedChange: BlockArchiveChange | null;
  undoEntries: BlockHistoryEntry[];
  redoEntries: BlockHistoryEntry[];
  retryCount: number;
  isLeaving: boolean;
}

export type BlockEditorEvent =
  | { type: 'retried' }
  | { type: 'loaded'; block: Block }
  | { type: 'loadRefused'; problem: BlockProblem }
  | { type: 'loadFailed' }
  | { type: 'refreshed' }
  | { type: 'itemRefreshed'; block: Block }
  | { type: 'refreshFailed' }
  | { type: 'nameChanged'; name: string }
  | { type: 'settingsChanged'; settings: Partial<BlockSettings> }
  | { type: 'entryAdded'; key: string; content: BlockEntryContent }
  | { type: 'entryRemoved'; key: string }
  | { type: 'entryMoved'; key: string; toIndex: number }
  | { type: 'dragStarted' }
  | { type: 'dragEnded' }
  | ({ type: 'draftRestored' } & KeptBlockDraft)
  | {
      type: 'draftChanged';
      draft: BlockDraft;
      timing: SaveTiming;
      previous: BlockDraft | null;
    }
  | { type: 'undoRequested' }
  | { type: 'redoRequested' }
  | { type: 'pageLeft' }
  | { type: 'saved'; block: Block }
  | { type: 'saveRefused'; problem: BlockProblem }
  | { type: 'saveUnconfirmed' }
  | ArchivableEditorEvent
  | { type: 'archiveSaved'; change: BlockArchiveChange }
  | { type: 'archiveRefused'; problem: BlockProblem }
  | { type: 'archiveUnconfirmed'; change: BlockArchiveChange };

export interface BlockEditorMachineTypes {
  context: BlockEditorContext;
  events: BlockEditorEvent;
}

export interface BlockEditorPieceInput {
  context: BlockEditorContext;
  event: BlockEditorEvent;
}

export type BlockEditorState = BlockDraft &
  Pick<
    BlockEditorContext,
    'nameError' | 'isArchived' | 'problem' | 'unconfirmedChange' | 'finishedChange'
  > & {
    phase: EditorPhase;
    saveStatus: SaveStatus;
    isLeaveBlocked: boolean;
    canUndo: boolean;
    canRedo: boolean;
  };

import type { Block, BlockApiInterface, ViewLimit } from '@run-my-day/core/block';
import type { CapturedBlock } from '@run-my-day/core/block-capture';
import type { BlockEntryContent, BlockEntryDraft } from '@run-my-day/core/block-editor';
import type {
  BlockChoice,
  BlockChoices,
  BlockEntryRow,
  BlockOutlook,
  BlockScreenMoment,
} from '@run-my-day/core/block-screen';

import type { EntryActions } from '../form/row-controls.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface BlockApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type BlockServerInterface = Omit<BlockApiInterface, 'listBlocks' | 'getBlock'>;

export interface BlockCaptureInput {
  onCaptured: (block: CapturedBlock) => void;
  onUnconfirmed: () => void;
}

export interface BlockAddFormProps {
  isShown: boolean;
  name: string;
  nameError: string | null;
  saveError: string | null;
  isSaving: boolean;
  onChangeName: (name: string) => void;
  onClear: () => void;
  onAdd: () => void;
  onAddAndOpen: () => void;
}

export interface BlockListMessageProps {
  phase: 'loading' | 'loadFailed';
  onRetry: () => void;
}

export interface BlocksLineProps {
  foundCount: number;
  blockCount: number;
  search: string;
  onSearch: (text: string) => void;
}

export interface BlockRowProps {
  block: Block;
  moment: BlockScreenMoment;
  isStriped: boolean;
}

export interface OverTextProps {
  minutes: number;
}

export interface BlockEditorScreenProps {
  id: string;
  onDone: () => void;
}

export interface BlockEditorMessageProps {
  hasFailed: boolean;
  error: string | null;
  onRetry: () => void;
}

export interface BlockDetailsProps {
  name: string;
  outlook: BlockOutlook;
  bufferMinutes: number;
  isRepeating: boolean;
  canEdit: boolean;
  onChangeBuffer: (bufferMinutes: number) => void;
  onChangeRepeat: (isRepeating: boolean) => void;
}

export type BlockBufferRowProps = Pick<
  BlockDetailsProps,
  'bufferMinutes' | 'canEdit' | 'onChangeBuffer'
>;

export type BlockRepeatRowProps = Pick<
  BlockDetailsProps,
  'isRepeating' | 'canEdit' | 'onChangeRepeat'
>;

export type BlockEntryActions = Pick<EntryActions, 'moveEntry' | 'startDrag' | 'endDrag'>;

export interface BlockEntryListProps {
  rows: BlockEntryRow[];
  canEdit: boolean;
  isArchived: boolean;
  isAdding: boolean;
  entryActions: BlockEntryActions;
  onOpenEntry: (key: string) => void;
  onOpenAdd: () => void;
}

export interface BlockEntryItemProps {
  row: BlockEntryRow;
  index: number;
  canEdit: boolean;
  onMove: (key: string, toIndex: number) => void;
  onOpen: (key: string) => void;
}

export interface BlockAddSheetProps {
  isOpen: boolean;
  choices: BlockChoices;
  onAdd: (content: BlockEntryContent) => void;
  onClose: () => void;
}

export interface BlockChoiceRowProps {
  choice: BlockChoice;
  onPress: () => void;
}

export interface BlockEntrySheetProps {
  entry: BlockEntryDraft | null;
  name: string;
  onChangeLimit: (key: string, limit: ViewLimit | null) => void;
  onOpenRoutine: (routineId: string) => void;
  onRemove: (key: string) => void;
  onClose: () => void;
}

export interface ViewLimitFieldProps {
  limit: ViewLimit | null;
  onChange: (limit: ViewLimit | null) => void;
}

export type LimitChoice = ViewLimit['unit'] | 'none';

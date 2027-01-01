import type { Block, BlockApiInterface } from '@run-my-day/core/block';
import type { BlockEntryContent, BlockEntryDraft } from '@run-my-day/core/block-editor';
import type { BlockChoices, BlockEntryRow, BlockOutlook } from '@run-my-day/core/block-screen';
import type { PropsWithChildren } from 'react';

import type { MoveActions } from '../form/row-controls.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface BlockApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type BlockServerInterface = Omit<BlockApiInterface, 'listBlocks' | 'getBlock'>;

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
  outlooks: ReadonlyMap<string, BlockOutlook>;
  isStriped: boolean;
  isHighlighted?: boolean;
}

export interface OverTextProps {
  minutes: number;
}

export interface BlockEditorProviderProps extends PropsWithChildren {
  id: string;
  onDone: () => void;
}

export interface BlockEditorScreenProps {
  id: string;
  onDone: () => void;
  onOpenAnnouncements: () => void;
  onOpenPlan: () => void;
}

export interface BlockAnnouncementsScreenProps {
  onBack: () => void;
}

export interface WarningLengthRowProps {
  warningSeconds: number;
  canEdit: boolean;
  onChange: (warningSeconds: number) => void;
}

export interface WarningLengthDialogProps {
  warningSeconds: number;
  onSave: (warningSeconds: number) => void;
  onClose: () => void;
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
  announcementsText: string;
  canEdit: boolean;
  onOpenAnnouncements: () => void;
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

export interface BlockEntryListProps {
  rows: BlockEntryRow[];
  canEdit: boolean;
  isArchived: boolean;
  isAdding: boolean;
  entryActions: MoveActions;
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

export interface BlockEntrySheetProps {
  entry: BlockEntryDraft | null;
  name: string;
  onOpenRoutine: (routineId: string) => void;
  onRemove: (key: string) => void;
  onClose: () => void;
}

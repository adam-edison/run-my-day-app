import type { ViewLimit } from '@run-my-day/core/block';
import {
  type BlockEntryContent,
  type BlockSettings,
  createBlockEditorMachine,
  type KeptBlockDraft,
  toBlockEditorState,
} from '@run-my-day/core/block-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import { useRecordedRefusal } from '../../device-data/hooks/use-recorded-refusal.hook';
import type { UndoControls } from '../../form/editor.domain';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import type { BlockEntryActions } from '../block.domain';
import { isBlockRejection, toArchiveNotice } from '../block.messages';

export function useBlockEditor(id: string, onDone: () => void) {
  const { blockApi, ids } = useAppClients();
  const { show: showNextPageNotice } = useContext(NextPageNoticeContext);
  const draftKey = useAddressKey('block-changes');
  const [machine] = useState(() => createBlockEditorMachine(blockApi, { id }));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const state = toBlockEditorState(snapshot);
  const isOpen = snapshot.matches('open');
  const showRefusal = useCallback(
    (refusal: string) => {
      if (isBlockRejection(refusal)) {
        send({ type: 'saveRefused', problem: { rejection: refusal } });
      }
    },
    [send]
  );
  useRecordedRefusal(id, isOpen, showRefusal);
  const { draft, savedDraft } = snapshot.context;
  const unsaved = { saved: savedDraft, draft };
  useKeepOnExpiry(draftKey, isOpen && state.saveStatus !== 'saved' ? unsaved : null);
  useRestoreKeptInput<KeptBlockDraft>(draftKey, isOpen, kept =>
    send({ type: 'draftRestored', ...kept })
  );
  const { finishedChange } = state;
  const savedName = savedDraft.name.trim();
  const finish = useCallback(() => {
    if (finishedChange !== null) {
      const message = toArchiveNotice(savedName, finishedChange);
      showNextPageNotice(message);
    }
    onDone();
  }, [finishedChange, onDone, savedName, showNextPageNotice]);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    isDone: state.phase === 'done',
    onDone: finish,
    send,
  });
  const undoControls: UndoControls = {
    canUndo: state.canUndo,
    canRedo: state.canRedo,
    onUndo: () => send({ type: 'undoRequested' }),
    onRedo: () => send({ type: 'redoRequested' }),
  };
  const entryActions: BlockEntryActions = {
    moveEntry: (key, toIndex) => send({ type: 'entryMoved', key, toIndex }),
    startDrag: () => send({ type: 'dragStarted' }),
    endDrag(key, toIndex) {
      send({ type: 'entryMoved', key, toIndex });
      send({ type: 'dragEnded' });
    },
  };

  return {
    ...leaveActions,
    state,
    savedName,
    undoControls,
    entryActions,
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeSettings: (settings: Partial<BlockSettings>) =>
      send({ type: 'settingsChanged', settings }),
    addEntry: (content: BlockEntryContent) =>
      send({ type: 'entryAdded', key: ids.createId(), content }),
    changeLimit: (key: string, limit: ViewLimit | null) =>
      send({ type: 'limitChanged', key, limit }),
    removeEntry: (key: string) => send({ type: 'entryRemoved', key }),
    archive: () => send({ type: 'archiveRequested' }),
    cancelArchive: () => send({ type: 'archiveCanceled' }),
    confirmArchive: () => send({ type: 'archiveConfirmed' }),
    restore: () => send({ type: 'restoreRequested' }),
  };
}

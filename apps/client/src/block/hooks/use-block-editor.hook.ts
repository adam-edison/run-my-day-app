import {
  type BlockEntryContent,
  type BlockSettings,
  createBlockEditorMachine,
  toBlockEditorState,
} from '@run-my-day/core/block-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptDraft } from '../../authentication/hooks/use-kept-draft.hook';
import { useRecordedRefusal } from '../../device-data/hooks/use-recorded-refusal.hook';
import { toArchiveActions, toMoveActions, toUndoControls } from '../../form/entry-actions.helpers';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { useAreaLeave } from '../../navigation/hooks/use-area-leave.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { isBlockRejection, toArchiveNotice } from '../block.messages';

export function useBlockEditor(id: string, onDone: () => void) {
  const { blockApi, ids } = useAppClients();
  const { show: showNextPageNotice } = useContext(NextPageNoticeContext);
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
  useKeptDraft({
    name: 'block-changes',
    isOpen,
    saveStatus: state.saveStatus,
    drafts: snapshot.context,
    send,
  });
  const { finishedChange } = state;
  const savedName = snapshot.context.savedDraft.name.trim();
  const finish = useCallback(() => {
    if (finishedChange !== null) {
      const message = toArchiveNotice(savedName, finishedChange);
      showNextPageNotice(message);
    }
    onDone();
  }, [finishedChange, onDone, savedName, showNextPageNotice]);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    hasError: state.saveStatus === 'invalid',
    isDone: state.phase === 'done',
    onDone: finish,
    send,
  });
  useAreaLeave(() => send({ type: 'pageLeft' }));
  const undoControls = toUndoControls(state, send);

  return {
    ...leaveActions,
    state,
    savedName,
    undoControls,
    entryActions: toMoveActions(send),
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    changeSettings: (settings: Partial<BlockSettings>) =>
      send({ type: 'settingsChanged', settings }),
    addEntry: (content: BlockEntryContent) =>
      send({ type: 'entryAdded', key: ids.createId(), content }),
    removeEntry: (key: string) => send({ type: 'entryRemoved', key }),
    ...toArchiveActions(send),
  };
}

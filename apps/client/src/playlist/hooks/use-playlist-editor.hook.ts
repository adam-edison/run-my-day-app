import type { CatalogTrack } from '@run-my-day/core/music-library';
import { type PlaylistOrder, toPlaylistTrack } from '@run-my-day/core/playlist';
import {
  createPlaylistEditorMachine,
  toPlaylistEditorState,
} from '@run-my-day/core/playlist-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeptDraft } from '../../authentication/hooks/use-kept-draft.hook';
import { useSaveRefusal } from '../../device-data/hooks/use-save-refusal.hook';
import { toEntryActions } from '../../form/entry-actions.helpers';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { ARCHIVE_NOTICES, isPlaylistRejection, toAddedNotice } from '../playlist.messages';

export function usePlaylistEditor(id: string, onDone: () => void) {
  const { playlistApi, ids } = useAppClients();
  const { show: showNextPageNotice } = useContext(NextPageNoticeContext);
  const addedNotice = useNotice();
  const [machine] = useState(() => createPlaylistEditorMachine(playlistApi, { id }));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const state = toPlaylistEditorState(snapshot);
  const isOpen = snapshot.matches('open');
  useSaveRefusal({ itemId: id, isOpen, isRejection: isPlaylistRejection, send });
  useKeptDraft({
    name: 'playlist-changes',
    isOpen,
    saveStatus: state.saveStatus,
    drafts: snapshot.context,
    send,
  });
  const { finishedChange } = state;
  const finish = useCallback(() => {
    if (finishedChange !== null) {
      showNextPageNotice(ARCHIVE_NOTICES[finishedChange]);
    }
    onDone();
  }, [finishedChange, onDone, showNextPageNotice]);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
    hasError: state.saveStatus === 'invalid',
    isDone: state.phase === 'done',
    onDone: finish,
    send,
  });

  return {
    ...leaveActions,
    state,
    addedNotice,
    entryActions: toEntryActions(send),
    retryLoad: () => send({ type: 'retried' }),
    changeName: (name: string) => send({ type: 'nameChanged', name }),
    chooseOrder: (order: PlaylistOrder) => send({ type: 'orderChosen', order }),
    addTrack(track: CatalogTrack): void {
      const playlistName = snapshot.context.savedDraft.name.trim();
      const message = toAddedNotice(playlistName);
      send({ type: 'trackAdded', key: ids.createId(), track: toPlaylistTrack(track) });
      addedNotice.show(message);
    },
    archive: () => send({ type: 'archiveRequested' }),
    restore: () => send({ type: 'restoreRequested' }),
  };
}

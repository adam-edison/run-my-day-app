import type { CatalogTrack } from '@run-my-day/core/music-library';
import { type PlaylistOrder, toPlaylistTrack } from '@run-my-day/core/playlist';
import {
  createPlaylistEditorMachine,
  type KeptPlaylistDraft,
  toPlaylistEditorState,
} from '@run-my-day/core/playlist-editor';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import { useSaveRefusal } from '../../device-data/hooks/use-save-refusal.hook';
import { toEntryActions } from '../../form/entry-actions.helpers';
import { useNotice } from '../../layout/hooks/use-notice.hook';
import { useBlockedLeave } from '../../navigation/hooks/use-blocked-leave.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { PlaylistNoticeContext } from '../playlist-notice.context';
import { ARCHIVE_NOTICES, isPlaylistRejection, toAddedNotice } from '../playlist.messages';

export function usePlaylistEditor(id: string, onDone: () => void) {
  const { playlistApi, ids } = useAppClients();
  const { show: showNextPageNotice } = useContext(PlaylistNoticeContext);
  const addedNotice = useNotice();
  const draftKey = useAddressKey('playlist-changes');
  const [machine] = useState(() => createPlaylistEditorMachine(playlistApi, { id }));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);
  const state = toPlaylistEditorState(snapshot);
  const isOpen = snapshot.matches('open');
  useSaveRefusal({ itemId: id, isOpen, isRejection: isPlaylistRejection, send });
  const { draft, savedDraft } = snapshot.context;
  const unsaved = { saved: savedDraft, draft };
  useKeepOnExpiry(draftKey, isOpen && state.saveStatus !== 'saved' ? unsaved : null);
  useRestoreKeptInput<KeptPlaylistDraft>(draftKey, isOpen, kept =>
    send({ type: 'draftRestored', ...kept })
  );
  const { finishedChange } = state;
  const finish = useCallback(() => {
    if (finishedChange !== null) {
      showNextPageNotice(ARCHIVE_NOTICES[finishedChange]);
    }
    onDone();
  }, [finishedChange, onDone, showNextPageNotice]);
  const leaveActions = useBlockedLeave({
    isLeaveBlocked: state.isLeaveBlocked,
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
      const playlistName = savedDraft.name.trim();
      const message = toAddedNotice(playlistName);
      send({ type: 'trackAdded', key: ids.createId(), track: toPlaylistTrack(track) });
      addedNotice.show(message);
    },
    archive: () => send({ type: 'archiveRequested' }),
    restore: () => send({ type: 'restoreRequested' }),
  };
}

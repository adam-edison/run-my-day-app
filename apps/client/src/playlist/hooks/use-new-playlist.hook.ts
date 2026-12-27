import type { CreateNamedItem } from '@run-my-day/core/name-capture';
import { createNameCaptureMachine } from '@run-my-day/core/name-capture';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddressKey, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import { useNameCapture } from '../../form/hooks/use-name-capture.hook';
import type { NewPlaylistDialogProps, NewPlaylistInput } from '../playlist.domain';
import { PLAYLIST_UNCONFIRMED_MESSAGE, toPlaylistSaveError } from '../playlist.messages';

export function useNewPlaylist({ onAdded, onUnconfirmed }: NewPlaylistInput) {
  const { playlistApi } = useAppClients();
  const nameKey = useAddressKey('new-playlist-name');
  const keptName = useKeptInput<string>(nameKey);
  const createItem = toCreateItem(playlistApi);
  const [isOpen, setIsOpen] = useState(keptName !== null);
  const { changeName, submit, ...capture } = useNameCapture({
    keptName,
    keptNameKey: nameKey,
    unconfirmedMessage: PLAYLIST_UNCONFIRMED_MESSAGE,
    createMachine: effects => createNameCaptureMachine(createItem, effects),
    toSaveError: toPlaylistSaveError,
    onCaptured: ({ id }) => {
      setIsOpen(false);
      onAdded(id);
    },
    onUnconfirmed,
  });
  const dialogProps: NewPlaylistDialogProps = {
    ...capture,
    isOpen,
    onChangeName: changeName,
    onAdd: () => submit(false),
    onClose(): void {
      changeName('');
      setIsOpen(false);
    },
  };

  return { open: () => setIsOpen(true), dialogProps };
}

function toCreateItem(playlistApi: PlaylistApiInterface): CreateNamedItem {
  return async (request, signal) => {
    const result = await playlistApi.createPlaylist(request, signal);
    return result.type === 'created' ? { type: 'created', id: result.playlist.id } : result;
  };
}

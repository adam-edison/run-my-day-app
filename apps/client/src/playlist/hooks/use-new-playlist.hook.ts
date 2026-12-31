import type { CreateNamedItem } from '@run-my-day/core/name-capture';
import { createNameCaptureMachine } from '@run-my-day/core/name-capture';
import type { PlaylistApiInterface } from '@run-my-day/core/playlist';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddressKey, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import { useAddedName } from '../../form/hooks/use-added-name.hook';
import { useNameCapture } from '../../form/hooks/use-name-capture.hook';
import type { NewPlaylistDialogProps, NewPlaylistInput } from '../playlist.domain';
import { PLAYLIST_UNCONFIRMED_MESSAGE, toPlaylistSaveError } from '../playlist.messages';

export function useNewPlaylist({ onAdded, onUnconfirmed }: NewPlaylistInput) {
  const { playlistApi } = useAppClients();
  const nameKey = useAddressKey('new-playlist-name');
  const keptName = useKeptInput<string>(nameKey);
  const createItem = toCreateItem(playlistApi);
  const [isOpen, setIsOpen] = useState(keptName !== null);
  const added = useAddedName(isOpen);
  const { changeName, submit, ...capture } = useNameCapture({
    added,
    keptName,
    keptNameKey: nameKey,
    unconfirmedMessage: PLAYLIST_UNCONFIRMED_MESSAGE,
    createMachine: effects => createNameCaptureMachine(createItem, effects),
    toSaveError: toPlaylistSaveError,
    onCaptured: ({ id, afterAdd }) => {
      setIsOpen(afterAdd === 'stay');
      onAdded(id);
    },
    onUnconfirmed,
  });
  const dialogProps: NewPlaylistDialogProps = {
    ...capture,
    isOpen,
    addedName: added.name,
    onChangeName: changeName,
    onAdd: () => submit('close'),
    onAddNext: () => submit('stay'),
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

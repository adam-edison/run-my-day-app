import { fromCallback } from 'xstate';

import type { MusicFolder, PickedMusicFolder } from '../music-library/music-library.domain';
import type {
  FolderAccessAnswer,
  MusicFolderChange,
  MusicFolderPick,
  MusicLibraryPorts,
  MusicLibraryRequestEvent,
} from './music-library-screen.domain';

export function createLibraryLoadRequest({ catalog }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent>(({ sendBack }) => {
    const answer = catalog.readSummary().then(
      (summary): MusicLibraryRequestEvent => ({ type: 'loaded', summary }),
      (): MusicLibraryRequestEvent => ({ type: 'loadFailed' })
    );
    void answer.then(sendBack);
  });
}

export function createFolderPickRequest({ folderAccess }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, MusicFolder[]>(({ input, sendBack }) => {
    const answer = folderAccess.pickFolder(input).then(toPickEvent, toChangeFailedEvent);
    void answer.then(sendBack);
  });
}

export function createAccessRequest({ folderAccess }: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, string>(({ input, sendBack }) => {
    const answer = folderAccess
      .requestAccess(input)
      .catch((): FolderAccessAnswer => 'refused')
      .then((access): MusicLibraryRequestEvent => ({ type: 'accessAnswered', answer: access }));
    void answer.then(sendBack);
  });
}

export function createFolderChangeRequest(ports: MusicLibraryPorts) {
  return fromCallback<MusicLibraryRequestEvent, MusicFolderChange>(({ input, sendBack }) => {
    const answer = changeFolders(ports, input).then(
      (summary): MusicLibraryRequestEvent => ({ type: 'changed', summary }),
      toChangeFailedEvent
    );
    void answer.then(sendBack);
  });
}

function toPickEvent(pick: MusicFolderPick): MusicLibraryRequestEvent {
  if (pick.type === 'picked') {
    return { type: 'picked', folder: pick.folder };
  }

  return pick.type === 'canceled'
    ? { type: 'pickCanceled' }
    : { type: 'pickRefused', refusal: pick };
}

function toChangeFailedEvent(): MusicLibraryRequestEvent {
  return { type: 'changeFailed' };
}

async function changeFolders(
  { catalog, folderAccess }: MusicLibraryPorts,
  change: MusicFolderChange
) {
  if (change.type === 'add') {
    await addPickedFolder({ catalog, folderAccess }, change.folder);
  } else if (change.type === 'clear') {
    await catalog.clearTracks();
  } else {
    await catalog.removeFolder(change.folderId);
    await folderAccess.forgetFolder(change.folderId).catch(() => undefined);
  }

  return catalog.readSummary();
}

async function addPickedFolder(
  { catalog, folderAccess }: Pick<MusicLibraryPorts, 'catalog' | 'folderAccess'>,
  folder: PickedMusicFolder
): Promise<void> {
  try {
    await catalog.addFolder(folder);
  } catch (error) {
    await folderAccess.forgetFolder(folder.id);
    throw error;
  }
}

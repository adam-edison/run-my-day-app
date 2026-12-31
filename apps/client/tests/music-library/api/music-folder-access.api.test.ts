import { afterEach, describe, expect, it, vi } from 'vitest';

import { MusicFolderAccessClient } from '../../../src/music-library/api/music-folder-access.client.web';
import { createFolderHandleFake } from '../../_fakes/music-library/folder-handle.fake';
import { FolderHandleStoreFake } from '../../_fakes/music-library/folder-handle-store.fake';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('music folders in the browser', () => {
  it('asks for the Brave setting in Brave on a computer without a folder picker', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh)', brave: {} });

    expect(new MusicFolderAccessClient().readSupport()).toBe('needsBraveSetting');
  });

  it('is supported in Brave after the setting adds the folder picker', () => {
    vi.stubGlobal('window', { showDirectoryPicker: () => undefined });
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh)', brave: {} });

    expect(new MusicFolderAccessClient().readSupport()).toBe('supported');
  });

  it('asks for Chrome in Brave on Android', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 10; K)', brave: {} });

    expect(new MusicFolderAccessClient().readSupport()).toBe('needsChromeOnAndroid');
  });

  it('is unsupported in Firefox on a computer', () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh) Firefox/150.0' });

    expect(new MusicFolderAccessClient().readSupport()).toBe('unsupported');
  });

  it('stores the picked folder "Rock" under its new id', async () => {
    const rock = createFolderHandleFake('Rock', {});
    vi.stubGlobal('window', { showDirectoryPicker: async () => rock });
    const handles = new FolderHandleStoreFake();
    const access = new MusicFolderAccessClient({ handles });

    const pick = await access.pickFolder([]);

    expect(pick).toEqual({ type: 'picked', folder: { id: expect.any(String), name: 'Rock' } });
    const folderId = pick.type === 'picked' ? pick.folder.id : '';
    expect(await handles.read(folderId)).toBe(rock);
  });

  it('answers canceled when the folder picker is closed', async () => {
    const canceled = new DOMException('The user aborted a request.', 'AbortError');
    vi.stubGlobal('window', { showDirectoryPicker: () => Promise.reject(canceled) });

    expect(await new MusicFolderAccessClient().pickFolder([])).toEqual({ type: 'canceled' });
  });

  it('refuses a new folder when access to the listed folder "Music" is denied', async () => {
    const rock = createFolderHandleFake('Rock', {});
    const music = createFolderHandleFake('Music', {}, 'denied');
    vi.stubGlobal('window', { showDirectoryPicker: async () => rock });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });

    const pick = await access.pickFolder([{ id: 'music', name: 'Music', problem: null }]);

    expect(pick).toEqual({ type: 'listedNotAllowed', folderId: 'music', folderName: 'Music' });
  });

  it.each([
    ['granted', 'allowed'],
    ['denied', 'refused'],
  ] as const)(
    'answers a request for access that the browser marks "%s" with "%s"',
    async (permission, answer) => {
      const music = createFolderHandleFake('Music', {}, permission);
      const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });

      expect(await access.requestAccess('music')).toBe(answer);
    }
  );

  it('adds a new folder when the listed folder "Card" has no stored handle', async () => {
    const rock = createFolderHandleFake('Rock', {});
    vi.stubGlobal('window', { showDirectoryPicker: async () => rock });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake() });

    const pick = await access.pickFolder([{ id: 'card', name: 'Card', problem: 'notFound' }]);

    expect(pick).toMatchObject({ type: 'picked', folder: { name: 'Rock' } });
  });

  it('opens a folder with its subfolder files, and answers no access and not found for two others', async () => {
    const song = { size: 500, lastModified: 1 };
    const music = createFolderHandleFake('Music', { 'a.mp3': song, Rock: { 'b.mp3': song } });
    const locked = createFolderHandleFake('Locked', {}, 'denied');
    const handles = new FolderHandleStoreFake({ music, locked });
    const access = new MusicFolderAccessClient({ handles });

    const [opened, ...others] = await access.openFolders(['music', 'locked', 'missing'], {
      signal: new AbortController().signal,
      reportFolders: () => undefined,
    });

    expect(opened).toMatchObject({
      type: 'opened',
      files: [{ path: 'a.mp3' }, { path: 'Rock/b.mp3' }],
    });
    expect(others).toEqual([
      { type: 'notOpened', problem: 'noAccess' },
      { type: 'notOpened', problem: 'notFound' },
    ]);
  });

  it('counts 1 of 3 folders, then 2 of 4, and ends at 4 of 4', async () => {
    const song = { size: 500, lastModified: 1 };
    const music = createFolderHandleFake('Music', {
      Rock: { Live: { 'a.mp3': song } },
      Jazz: { 'b.mp3': song },
    });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });
    const counts: string[] = [];

    await access.openFolders(['music'], {
      signal: new AbortController().signal,
      reportFolders: ({ checkedCount, foundCount }) =>
        counts.push(`${checkedCount} / ${foundCount}`),
    });

    expect(counts).toEqual(['0 / 1', '1 / 3', '2 / 4', '3 / 4', '4 / 4']);
  });

  it('lists no more folders after its scan ends', async () => {
    const song = { size: 500, lastModified: 1 };
    const music = createFolderHandleFake('Music', { Rock: { 'a.mp3': song }, Jazz: {} });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });
    const controller = new AbortController();
    const counts: number[] = [];

    await access.openFolders(['music'], {
      signal: controller.signal,
      reportFolders({ checkedCount }) {
        counts.push(checkedCount);
        if (checkedCount === 1) {
          controller.abort();
        }
      },
    });

    expect(counts).toEqual([0, 1]);
  });

  it('opens a file with its size and its change date', async () => {
    const music = createFolderHandleFake('Music', { 'a.mp3': { size: 500, lastModified: 42 } });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });

    const [folder] = await access.openFolders(['music'], {
      signal: new AbortController().signal,
      reportFolders: () => undefined,
    });
    const file = folder?.type === 'opened' ? await folder.files[0]?.open() : undefined;

    expect(file).toMatchObject({ type: 'opened', version: { size: 500, modifiedAt: 42 } });
  });

  it('opens the file "Rock/Live/song.mp3" of a listed folder', async () => {
    const live = { 'song.mp3': { size: 7, lastModified: 1 } };
    const music = createFolderHandleFake('Music', { Rock: { Live: live } });
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });

    const opened = await access.openFile({ folderId: 'music', path: 'Rock/Live/song.mp3' });

    expect(opened).toMatchObject({ type: 'opened', file: { name: 'song.mp3', size: 7 } });
  });

  it('tells a file that is gone from a file in a folder that is gone or not listed', async () => {
    const music = createFolderHandleFake('Music', {});
    const drive = createFolderHandleFake('Drive', {});
    vi.spyOn(drive, 'keys').mockImplementation(() => {
      throw new DOMException('The folder could not be found.', 'NotFoundError');
    });
    const handles = new FolderHandleStoreFake({ music, drive });
    const access = new MusicFolderAccessClient({ handles });

    const gone = await access.openFile({ folderId: 'music', path: 'Rock/song.mp3' });
    const onGoneDrive = await access.openFile({ folderId: 'drive', path: 'song.mp3' });
    const unlisted = await access.openFile({ folderId: 'other', path: 'song.mp3' });

    const types = [gone, onGoneDrive, unlisted].map(opened => opened.type);
    expect(types).toEqual(['gone', 'notFound', 'notFound']);
  });

  it('opens no file when access to the folder is denied', async () => {
    const content = { 'song.mp3': { size: 7, lastModified: 1 } };
    const music = createFolderHandleFake('Music', content, 'denied');
    const access = new MusicFolderAccessClient({ handles: new FolderHandleStoreFake({ music }) });

    const opened = await access.openFile({ folderId: 'music', path: 'song.mp3' });

    expect(opened).toEqual({ type: 'refused' });
  });
});

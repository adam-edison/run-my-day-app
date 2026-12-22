import type { Page } from '@playwright/test';

import type { MusicBrowser, MusicFileKind, MusicFolderPage } from './music-folders.domain';

const SAMPLES_PER_SECOND = 44_100;
const FLAC_INFO_LENGTH = 34;

const musicFileContents: Record<MusicFileKind, () => Buffer> = {
  song: () => createFlacHeader(SAMPLES_PER_SECOND * 200),
  noLength: () => createFlacHeader(0),
  broken: () => Buffer.from('not music'),
  text: () => Buffer.from('a note'),
};

export async function useMusicFolders(page: Page, browser: MusicBrowser): Promise<void> {
  await page.addInitScript(startBrowser => {
    const musicPage = window as unknown as MusicFolderPage;
    musicPage.nextMusicFolder = null;
    musicPage.refusedMusicFolders = [];
    musicPage.heldMusicFiles = null;

    if (startBrowser === 'brave') {
      Object.defineProperty(navigator, 'brave', { value: {} });
    }

    if (startBrowser === 'unsupported' || startBrowser === 'brave') {
      Reflect.deleteProperty(window, 'showDirectoryPicker');
      return;
    }

    musicPage.showDirectoryPicker = async () => {
      if (musicPage.nextMusicFolder === null) {
        throw new DOMException('The user aborted a request.', 'AbortError');
      }

      let folder = await navigator.storage.getDirectory();
      for (const name of musicPage.nextMusicFolder.split('/')) {
        folder = await folder.getDirectoryHandle(name);
      }
      return folder;
    };

    Object.defineProperty(FileSystemHandle.prototype, 'requestPermission', {
      async value(this: FileSystemHandle) {
        return musicPage.refusedMusicFolders.includes(this.name) ? 'denied' : 'granted';
      },
    });

    const readFile = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = async function getFile() {
      await musicPage.heldMusicFiles;
      return readFile.call(this);
    };

    if (startBrowser === 'android') {
      FileSystemHandle.prototype.isSameEntry = async () => false;
      FileSystemDirectoryHandle.prototype.resolve = async () => null;
    }
  }, browser);
}

export async function writeMusicFile(page: Page, path: string, kind: MusicFileKind): Promise<void> {
  const content = musicFileContents[kind]();
  await page.evaluate(
    async ({ names, bytes }) => {
      let folder = await navigator.storage.getDirectory();
      for (const name of names.slice(0, -1)) {
        folder = await folder.getDirectoryHandle(name, { create: true });
      }
      const file = await folder.getFileHandle(names.at(-1) ?? '', { create: true });
      const writer = await file.createWritable();
      await writer.write(new Uint8Array(bytes));
      await writer.close();
    },
    { names: path.split('/'), bytes: [...content] }
  );
}

export async function deleteMusicEntry(page: Page, path: string): Promise<void> {
  await page.evaluate(async names => {
    let folder = await navigator.storage.getDirectory();
    for (const name of names.slice(0, -1)) {
      folder = await folder.getDirectoryHandle(name);
    }
    await folder.removeEntry(names.at(-1) ?? '', { recursive: true });
  }, path.split('/'));
}

export async function pickMusicFolder(page: Page, path: string | null): Promise<void> {
  await chooseNextMusicFolder(page, path);
  await page.getByRole('button', { name: 'Add folder' }).click();
}

export async function chooseNextMusicFolder(page: Page, path: string | null): Promise<void> {
  await page.evaluate(nextFolder => {
    (window as unknown as MusicFolderPage).nextMusicFolder = nextFolder;
  }, path);
}

export async function refuseMusicFolder(page: Page, name: string): Promise<void> {
  await page.evaluate(refusedName => {
    (window as unknown as MusicFolderPage).refusedMusicFolders.push(refusedName);
  }, name);
}

export async function holdMusicFiles(page: Page): Promise<void> {
  await page.evaluate(() => {
    const musicPage = window as unknown as MusicFolderPage;
    musicPage.heldMusicFiles = new Promise(resolve => {
      musicPage.releaseMusicFiles = resolve;
    });
  });
}

export async function releaseMusicFiles(page: Page): Promise<void> {
  await page.evaluate(() => (window as unknown as MusicFolderPage).releaseMusicFiles());
}

function createFlacHeader(sampleCount: number): Buffer {
  const info = Buffer.alloc(FLAC_INFO_LENGTH);
  const blockSize = 4096;
  const stereo = 1 << 9;
  const sixteenBits = 15 << 4;
  info.writeUInt16BE(blockSize, 0);
  info.writeUInt16BE(blockSize, 2);
  info.writeUInt32BE(((SAMPLES_PER_SECOND << 12) | stereo | sixteenBits) >>> 0, 10);
  info.writeUInt32BE(sampleCount, 14);
  return Buffer.concat([Buffer.from('fLaC'), Buffer.from([0x80, 0, 0, FLAC_INFO_LENGTH]), info]);
}

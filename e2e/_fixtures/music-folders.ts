import type { Page } from '@playwright/test';

import type {
  MusicBrowser,
  MusicFileKind,
  MusicFolderPage,
  MusicTags,
} from './music-folders.domain';
import { createSong } from './music-song';

const musicFileContents: Record<MusicFileKind, () => Buffer> = {
  song: () => createSong(200),
  noLength: () => createSong(0),
  broken: () => Buffer.from('not music'),
  text: () => Buffer.from('a note'),
};

export async function useMusicFolders(page: Page, browser: MusicBrowser): Promise<void> {
  await page.addInitScript(startBrowser => {
    const musicPage = window as unknown as MusicFolderPage;
    musicPage.nextMusicFolder = null;
    musicPage.refusedMusicFolders = [];
    musicPage.heldMusicFiles = null;
    musicPage.heldMusicFolders = null;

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

    const readEntries = FileSystemDirectoryHandle.prototype.entries;
    FileSystemDirectoryHandle.prototype.entries = async function* entries() {
      await musicPage.heldMusicFolders;
      yield* readEntries.call(this);
      return undefined;
    };

    if (startBrowser === 'android') {
      FileSystemHandle.prototype.isSameEntry = async () => false;
      FileSystemDirectoryHandle.prototype.resolve = async () => null;
    }
  }, browser);
}

export async function writeMusicFile(page: Page, path: string, kind: MusicFileKind): Promise<void> {
  await writeMusicContent(page, path, musicFileContents[kind]());
}

export async function writeTaggedSong(
  page: Page,
  path: string,
  { lengthInSeconds = 200, ...tags }: MusicTags & { lengthInSeconds?: number }
): Promise<void> {
  await writeMusicContent(page, path, createSong(lengthInSeconds, tags));
}

export async function writeNumberedSongs(
  page: Page,
  folderName: string,
  count: number
): Promise<void> {
  const content = createSong(200);
  await page.evaluate(
    async ({ name, songCount, bytes }) => {
      const root = await navigator.storage.getDirectory();
      const folder = await root.getDirectoryHandle(name, { create: true });
      const numbers = Array.from({ length: songCount }, (_, index) => index + 1);
      for (let start = 0; start < songCount; start += 100) {
        await Promise.all(
          numbers.slice(start, start + 100).map(async number => {
            const partName = `Part ${Math.ceil(number / 500)}`;
            const part = await folder.getDirectoryHandle(partName, { create: true });
            const fileName = `Song ${String(number).padStart(4, '0')}.flac`;
            const file = await part.getFileHandle(fileName, { create: true });
            const writer = await file.createWritable();
            await writer.write(new Uint8Array(bytes));
            await writer.close();
          })
        );
      }
    },
    { name: folderName, songCount: count, bytes: [...content] }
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

export async function allowMusicFolders(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as MusicFolderPage).refusedMusicFolders = [];
  });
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

async function writeMusicContent(page: Page, path: string, content: Buffer): Promise<void> {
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

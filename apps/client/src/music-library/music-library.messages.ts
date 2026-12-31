import {
  MUSIC_FOLDER_LIMIT,
  type MusicFolderProblem,
  type UnaddedFileReason,
} from '@run-my-day/core/music-library';
import type { TrackFileDetail } from '@run-my-day/core/track-file';
import type {
  FileProgress,
  FolderProgress,
  MusicFolderSupport,
  MusicLibraryNotice,
} from '@run-my-day/core/music-library-screen';

const SECONDS_PER_MINUTE = 60;

const numberFormat = new Intl.NumberFormat('en-US');

export const PROBLEM_TEXTS: Record<MusicFolderProblem, string> = {
  notFound: 'Not found',
  noAccess: 'No access',
};

export const SUPPORT_TEXTS: Record<Exclude<MusicFolderSupport, 'supported'>, string> = {
  needsBraveSetting:
    'Brave turns off access to folders until you change one setting. ' +
    'You do this once on each computer.',
  needsChromeOnAndroid:
    "This browser can't read music folders. " +
    'Open Run My Day in Chrome on this phone to use your music.',
  unsupported: "This browser can't read music folders. Use Chrome or Brave on a computer.",
};

export const REASON_TEXTS: Record<UnaddedFileReason, string> = {
  noLength: 'No length in its tags',
  unreadableTags: 'Its tags could not be read',
};

export const DETAIL_LABELS: Record<TrackFileDetail, string> = {
  title: 'Title',
  artist: 'Artist',
  album: 'Album',
  length: 'Length',
  fileName: 'File name',
};

const noticeTexts: Record<MusicLibraryNotice['type'], (folderName: string) => string> = {
  folderLimit: () => `You can add up to ${MUSIC_FOLDER_LIMIT} music folders.`,
  alreadyAdded: name => `"${name}" is already on your list.`,
  insideListed: name => `This folder is already included, because it is inside "${name}".`,
  containsListed: name =>
    `This folder contains "${name}", which is already on your list. Remove "${name}" first.`,
  listedNotAllowed: name => `Allow access to "${name}" to add another folder.`,
  changeFailed: () => 'Your music folders could not be changed. Try again.',
  clearFailed: () => 'Your library could not be cleared. Try again.',
  scanFailed: () => 'The scan could not finish. Press Scan to try again.',
};

export function toNoticeText(notice: MusicLibraryNotice): string {
  const folderName = 'folderName' in notice ? notice.folderName : '';
  return noticeTexts[notice.type](folderName);
}

export function toTrackCountText(trackCount: number): string {
  if (trackCount === 0) {
    return 'No tracks yet';
  }

  return trackCount === 1 ? '1 track' : `${numberFormat.format(trackCount)} tracks`;
}

export function toUnaddedCountText(fileCount: number): string {
  return fileCount === 1 ? '1 file not added' : `${numberFormat.format(fileCount)} files not added`;
}

export function toChangedCountText(trackCount: number): string {
  return trackCount === 1
    ? '1 playlist track changed'
    : `${numberFormat.format(trackCount)} playlist tracks changed`;
}

export function toClearLibraryText(trackCount: number): string {
  const tracks = toTrackCountText(trackCount);
  const removedTracks = trackCount === 1 ? tracks : `all ${tracks}`;
  return (
    `This removes ${removedTracks} from the library. ` +
    'Your music files, folders, and playlists stay.'
  );
}

export function toFolderProgressText({ checkedCount, foundCount }: FolderProgress): string {
  return `${numberFormat.format(checkedCount)} / ${numberFormat.format(foundCount)} folders`;
}

export function toFileProgressText({ readCount, fileCount, timeLeft }: FileProgress): string {
  const files = `${numberFormat.format(readCount)} / ${numberFormat.format(fileCount)} files`;

  if (timeLeft.type === 'unknown') {
    return files;
  }

  if (timeLeft.seconds < SECONDS_PER_MINUTE) {
    return `${files} · less than 1 min left`;
  }

  const minutes = Math.round(timeLeft.seconds / SECONDS_PER_MINUTE);
  return `${files} · ~${numberFormat.format(minutes)} min left`;
}

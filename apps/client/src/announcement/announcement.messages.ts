import type { SpeechPreparationState, VoiceDownload } from '@run-my-day/core/speech-preparation';

const BYTES_PER_MEGABYTE = 1_000_000;

const numberFormat = new Intl.NumberFormat('en-US');

export const DOWNLOAD_FAILED_TEXT = 'Could not download';

export const DOWNLOAD_AGAIN_LABEL = 'Download the voice again';

export function toVoiceText({ voice, download, isPreparing }: SpeechPreparationState): string {
  if (voice === 'downloading') {
    return `Downloading, ${toDownloadPercent(download)}%`;
  }

  if (voice === 'failed') {
    return DOWNLOAD_FAILED_TEXT;
  }

  if (voice === 'checking') {
    return '';
  }

  return isPreparing ? 'Preparing' : 'Ready';
}

export function toDownloadText(download: VoiceDownload | null): string {
  if (download === null) {
    return '';
  }

  const loaded = Math.round(download.loadedBytes / BYTES_PER_MEGABYTE);
  const total = Math.round(download.totalBytes / BYTES_PER_MEGABYTE);
  return `${numberFormat.format(loaded)} / ${numberFormat.format(total)} MB`;
}

export function toPreparedText(count: number): string {
  return count === 1 ? '1 announcement' : `${numberFormat.format(count)} announcements`;
}

export function toPreparedShareText({
  preparedCount,
  textCount,
}: Pick<SpeechPreparationState, 'preparedCount' | 'textCount'>): string {
  return `${numberFormat.format(preparedCount)} / ${numberFormat.format(textCount)}`;
}

function toDownloadPercent(download: VoiceDownload | null): number {
  return download === null ? 0 : Math.floor((download.loadedBytes / download.totalBytes) * 100);
}

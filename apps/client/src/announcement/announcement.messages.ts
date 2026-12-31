import type { SpeechPreparationState, VoiceDownload } from '@run-my-day/core/speech-preparation';

import type { VoiceProblem } from './announcement.domain';

const BYTES_PER_MEGABYTE = 1_000_000;

const numberFormat = new Intl.NumberFormat('en-US');

const voiceProblems: Partial<Record<SpeechPreparationState['voice'], VoiceProblem>> = {
  failed: { text: 'Could not download', retryLabel: 'Download the voice again' },
  startFailed: { text: 'Could not start', retryLabel: 'Start the voice again' },
};

export function toVoiceProblem(voice: SpeechPreparationState['voice']): VoiceProblem | null {
  return voiceProblems[voice] ?? null;
}

export function toVoiceText(state: SpeechPreparationState): string {
  const { voice, download, isPrepared } = state;

  if (voice === 'downloading') {
    return `Downloading, ${toDownloadPercent(download)}%`;
  }

  const problem = toVoiceProblem(voice);

  if (problem !== null) {
    return problem.text;
  }

  if (voice === 'checking') {
    return '';
  }

  return isPrepared ? 'Ready' : `${toPreparedShareText(state)} prepared`;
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

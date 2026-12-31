import {
  BYTES_PER_MEGABYTE,
  LOWEST_SPACE_LIMIT,
  type SpeechPreparationState,
  toSizeAmount,
  type VoiceDownload,
} from '@run-my-day/core/speech-preparation';

import type { VoiceProblem } from './announcement.domain';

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

  const loaded = toMegabytes(download.loadedBytes);
  const total = toMegabytes(download.totalBytes);
  return `${numberFormat.format(loaded)} / ${numberFormat.format(total)} MB`;
}

export function toVoiceReadyText({ voice, voiceBytes }: SpeechPreparationState): string {
  if (voice !== 'ready') {
    return '';
  }

  const megabytes = toMegabytes(voiceBytes);
  return megabytes === 0 ? 'Ready' : `Ready, ${toMegabytesText(megabytes)}`;
}

export function toPreparedText(state: SpeechPreparationState): string {
  const { preparedCount, textCount, isSpaceFull } = state;
  const count = numberFormat.format(preparedCount);
  const size = toPreparedSizeText(state);

  if (isSpaceFull) {
    return `${count} of ${numberFormat.format(textCount)}, ${size}`;
  }

  return preparedCount === 1 ? `1 announcement, ${size}` : `${count} announcements, ${size}`;
}

export function toUsedSpaceText({ voice, usedBytes }: SpeechPreparationState): string {
  const megabytes = toMegabytes(usedBytes);
  return voice === 'checking' ? '' : toMegabytesText(megabytes);
}

export function toMegabytesText(megabytes: number): string {
  const { text, unit } = toSizeAmount(megabytes);
  return `${text} ${unit}`;
}

export function toAllowedSpaceText(highestSpaceLimit: number): string | undefined {
  return Number.isFinite(highestSpaceLimit)
    ? `This browser allows up to ${toMegabytesText(highestSpaceLimit)}.`
    : undefined;
}

export function toSpaceLimitError(highestSpaceLimit: number): string {
  const lowest = toMegabytesText(LOWEST_SPACE_LIMIT);
  return Number.isFinite(highestSpaceLimit)
    ? `Use steps of 100 MB, from ${lowest} to ${toMegabytesText(highestSpaceLimit)}.`
    : `Use steps of 100 MB, from ${lowest}.`;
}

export function toPreparedShareText({
  preparedCount,
  textCount,
}: Pick<SpeechPreparationState, 'preparedCount' | 'textCount'>): string {
  return `${numberFormat.format(preparedCount)} / ${numberFormat.format(textCount)}`;
}

function toPreparedSizeText({ voiceBytes, usedBytes }: SpeechPreparationState): string {
  const megabytes = toMegabytes(usedBytes) - toMegabytes(voiceBytes);
  const isBelowOne = megabytes === 0 && usedBytes > voiceBytes;
  return isBelowOne ? 'under 1 MB' : toMegabytesText(megabytes);
}

function toMegabytes(bytes: number): number {
  return Math.round(bytes / BYTES_PER_MEGABYTE);
}

function toDownloadPercent(download: VoiceDownload | null): number {
  return download === null ? 0 : Math.floor((download.loadedBytes / download.totalBytes) * 100);
}

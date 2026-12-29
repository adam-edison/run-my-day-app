import type { SpeechPreparationSnapshot } from './speech-preparation-actor.domain';
import type { SpeechPreparationContext, SpeechPreparationState } from './speech-preparation.domain';

const voiceStates = {
  closed: 'checking',
  checking: 'checking',
  downloading: 'downloading',
  failed: 'failed',
  startFailed: 'startFailed',
  resting: 'ready',
  opening: 'ready',
  speaking: 'ready',
} as const;

export function toSpeechPreparationState({
  value,
  context,
}: SpeechPreparationSnapshot): SpeechPreparationState {
  const { texts, lengths, download } = context;
  const wanted = texts ?? [];
  return {
    voice: voiceStates[value],
    download,
    preparedCount: wanted.filter(text => lengths.has(text)).length,
    textCount: wanted.length,
    isPreparing: value === 'opening' || value === 'speaking',
    lengths,
  };
}

export function listMissingTexts({
  texts,
  lengths,
  refusedTexts,
}: SpeechPreparationContext): string[] {
  const wanted = texts ?? [];
  return wanted.filter(text => !lengths.has(text) && !refusedTexts.has(text));
}

export function listUnusedTexts({ texts, lengths }: SpeechPreparationContext): string[] {
  if (texts === null) {
    return [];
  }

  const wanted = new Set(texts);
  return [...lengths.keys()].filter(text => !wanted.has(text));
}

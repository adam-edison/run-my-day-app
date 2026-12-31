import type { SpeechPreparationSnapshot } from './speech-preparation-actor.domain';
import type { SpeechPreparationState } from './speech-preparation.domain';
import { listMissingTexts, toSpeechBytes } from './speech-space.helpers';

const voiceStates = {
  closed: 'checking',
  checking: 'checking',
  downloading: 'downloading',
  failed: 'failed',
  startFailed: 'startFailed',
  resting: 'ready',
  opening: 'ready',
  speaking: 'ready',
  saving: 'ready',
} as const;

export function toSpeechPreparationState({
  value,
  context,
}: SpeechPreparationSnapshot): SpeechPreparationState {
  const { texts, lengths, download } = context;
  const wanted = texts ?? [];
  const isPrepared = value === 'resting' && texts !== null;
  const voiceBytes = download?.loadedBytes ?? context.voiceBytes;
  return {
    voice: voiceStates[value],
    download,
    preparedCount: wanted.filter(text => lengths.has(text)).length,
    textCount: wanted.length,
    isPrepared,
    isSpaceFull: isPrepared && listMissingTexts(context).length > 0,
    voiceBytes,
    usedBytes: voiceBytes + toSpeechBytes(context),
    lengths,
  };
}

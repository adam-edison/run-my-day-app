import { assertEvent } from 'xstate';

import type {
  SpeechPreparationContext,
  SpeechPreparationPieceInput,
} from './speech-preparation.domain';
import { toRoomFor } from './speech-space.helpers';

export function toEmptyContents({
  spaceLimit,
  fullVoiceBytes,
}: Pick<SpeechPreparationContext, 'spaceLimit' | 'fullVoiceBytes'>): SpeechPreparationContext {
  return {
    spaceLimit,
    fullVoiceBytes,
    texts: null,
    lengths: new Map(),
    sizes: new Map(),
    refusedTexts: new Set(),
    made: null,
    download: null,
    voiceBytes: 0,
  };
}

export function toTextContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'textsChanged');
  return { texts: event.texts };
}

export function toSpaceLimitContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'spaceLimitChanged');
  return { spaceLimit: event.spaceLimit };
}

export function toCheckContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'checked');
  const { saved, voiceBytes } = event;
  const lengths = [...saved].map(([text, { milliseconds }]) => [text, milliseconds] as const);
  const sizes = [...saved].map(([text, { byteCount }]) => [text, byteCount] as const);
  return { lengths: new Map(lengths), sizes: new Map(sizes), voiceBytes };
}

export function toDownloadContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'downloaded');
  return { download: event.download };
}

export function toVoiceContents({ event }: SpeechPreparationPieceInput) {
  assertEvent(event, ['voiceOpened', 'voiceFailed']);
  return { voiceBytes: event.voiceBytes };
}

export function toSizeContents({ context, event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'spoken');
  const { text, file } = event;
  return { sizes: new Map(context.sizes).set(text, file.bytes.byteLength) };
}

export function hasRoom(input: SpeechPreparationPieceInput): boolean {
  assertEvent(input.event, 'spoken');
  const { sizes } = toSizeContents(input);
  return toRoomFor(input.event.text, { ...input.context, sizes }).hasRoom;
}

export function toMadeContents(input: SpeechPreparationPieceInput) {
  assertEvent(input.event, 'spoken');
  const { text, file } = input.event;
  const { sizes } = toSizeContents(input);
  const { textsToRemove } = toRoomFor(text, { ...input.context, sizes });
  const lengths = toKeptLengths(input.context.lengths, textsToRemove);
  return { sizes, lengths, made: { text, file, textsToRemove } };
}

export function toSavedContents({ context }: SpeechPreparationPieceInput) {
  const { made, lengths } = context;
  return made === null
    ? {}
    : { made: null, lengths: new Map(lengths).set(made.text, made.file.milliseconds) };
}

export function toRefusalContents({ context, event }: SpeechPreparationPieceInput) {
  assertEvent(event, 'speechRefused');
  return { made: null, refusedTexts: new Set(context.refusedTexts).add(event.text) };
}

export function toKeptLengths(
  lengths: SpeechPreparationContext['lengths'],
  removedTexts: string[]
): Map<string, number> {
  const removed = new Set(removedTexts);
  const kept = [...lengths].filter(([text]) => !removed.has(text));
  return new Map(kept);
}

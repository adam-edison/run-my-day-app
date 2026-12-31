import { BYTES_PER_MEGABYTE } from './space-limit.domain';
import type { SpeechPreparationContext, SpeechRoom } from './speech-preparation.domain';

const PLACE_OF_UNUSED = Number.MAX_SAFE_INTEGER;

export function listTextsToRemove(context: SpeechPreparationContext): string[] {
  if (context.texts === null) {
    return [];
  }

  const placed = listLastNeededFirst(context);
  const unused = placed.filter(({ place }) => place === PLACE_OF_UNUSED);
  const wanted = placed.filter(({ place }) => place !== PLACE_OF_UNUSED);
  const unusedTexts = unused.map(({ text }) => text);
  const wantedTexts = wanted.map(({ text }) => text);
  const excessBytes = toByteCount(context, wantedTexts) - toSpeechLimit(context);
  return [...unusedTexts, ...takeUntilFreed(context, wantedTexts, excessBytes)];
}

export function toRoomFor(newText: string, context: SpeechPreparationContext): SpeechRoom {
  const newPlace = (context.texts ?? []).indexOf(newText);
  const newBytes = context.sizes.get(newText) ?? 0;
  const excessBytes = toSpeechBytes(context) + newBytes - toSpeechLimit(context);
  const neededLater = listLastNeededFirst(context).filter(({ place }) => place > newPlace);
  const laterTexts = neededLater.map(({ text }) => text);
  const textsToRemove = takeUntilFreed(context, laterTexts, excessBytes);
  const isEnough = toByteCount(context, textsToRemove) >= excessBytes;
  return { hasRoom: newPlace !== -1 && isEnough, textsToRemove };
}

export function listNextTextToPrepare(context: SpeechPreparationContext): string[] {
  const next = listMissingTexts(context).slice(0, 1);
  return next.filter(text => !context.sizes.has(text) || toRoomFor(text, context).hasRoom);
}

export function listMissingTexts({
  texts,
  lengths,
  refusedTexts,
}: SpeechPreparationContext): string[] {
  const wanted = texts ?? [];
  return wanted.filter(text => !lengths.has(text) && !refusedTexts.has(text));
}

export function toSpeechBytes(context: SpeechPreparationContext): number {
  const preparedTexts = [...context.lengths.keys()];
  return toByteCount(context, preparedTexts);
}

function listLastNeededFirst({ texts, lengths }: SpeechPreparationContext) {
  const textPlaces = (texts ?? []).map((text, place) => [text, place] as const);
  const places = new Map(textPlaces);
  const placed = [...lengths.keys()].map(text => ({
    text,
    place: places.get(text) ?? PLACE_OF_UNUSED,
  }));
  return placed.sort((one, other) => other.place - one.place);
}

function takeUntilFreed(
  context: SpeechPreparationContext,
  texts: string[],
  bytesToFree: number
): string[] {
  let freedBytes = 0;
  return texts.filter(text => {
    const isNeeded = freedBytes < bytesToFree;
    freedBytes += isNeeded ? toByteCount(context, [text]) : 0;
    return isNeeded;
  });
}

function toByteCount({ sizes }: SpeechPreparationContext, texts: string[]): number {
  return texts.reduce((bytes, text) => bytes + (sizes.get(text) ?? 0), 0);
}

function toSpeechLimit({ spaceLimit, fullVoiceBytes }: SpeechPreparationContext): number {
  return spaceLimit * BYTES_PER_MEGABYTE - fullVoiceBytes;
}

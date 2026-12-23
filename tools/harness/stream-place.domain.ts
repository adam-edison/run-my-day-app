import { HarnessError } from './harness.error';

const MOST_STREAMS = 8;
const NUMBERS_TEXT = /^(\d+),(\d+)$/;
const NUMBERS_HELP = 'Give the streams of the Mac mini, then of the MacBook Pro, such as 4,2.';

export const COMPUTER_NAMES = { macMini: 'Mac mini', macBookPro: 'MacBook Pro' };

export type Computer = keyof typeof COMPUTER_NAMES;

export type StreamNumbers = Record<Computer, number>;

export interface StreamPlace {
  stream: number;
  computer: Computer;
  appCopyId: string;
}

export function parseStreamNumbers(text: string): StreamNumbers {
  const [, macMiniText, macBookProText] = NUMBERS_TEXT.exec(text) ?? [];

  if (macMiniText === undefined || macBookProText === undefined) {
    throw new HarnessError(`Cannot read the stream numbers "${text}". ${NUMBERS_HELP}`);
  }

  const numbers = { macMini: Number(macMiniText), macBookPro: Number(macBookProText) };
  const problem = findNumbersProblem(numbers);

  if (problem !== undefined) {
    throw new HarnessError(`${problem} ${NUMBERS_HELP}`);
  }

  return numbers;
}

export function findNumbersProblem({ macMini, macBookPro }: StreamNumbers): string | undefined {
  const total = macMini + macBookPro;

  if (total === 0) {
    return 'The harness needs at least 1 stream.';
  }

  return total > MOST_STREAMS
    ? `The harness runs at most ${MOST_STREAMS} streams, not ${total}.`
    : undefined;
}

export function placeStreams({
  macMini,
  macBookPro,
}: StreamNumbers): Omit<StreamPlace, 'appCopyId'>[] {
  const streams = Array.from({ length: macMini + macBookPro }, (_, index) => index + 1);
  return streams.map(stream => ({
    stream,
    computer: stream <= macMini ? 'macMini' : 'macBookPro',
  }));
}

export function listComputers(places: Pick<StreamPlace, 'computer'>[]): Computer[] {
  const computers = places.map(place => place.computer);
  return [...new Set(computers)];
}

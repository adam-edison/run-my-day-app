import { hasSharedArea } from './harness.domain';

export type BuildState = 'planning' | 'waiting' | 'building';

export interface TicketBuild {
  ticketNumber: number;
  areas: string[];
  state: BuildState;
}

export function listTicketsAhead(ticketNumber: number, builds: TicketBuild[]): number[] {
  const own = builds.find(build => build.ticketNumber === ticketNumber);

  if (own === undefined || own.state === 'building') {
    return [];
  }

  const waiting = builds.filter(({ state }) => state === 'waiting');
  const place = waiting.indexOf(own);
  const waitingLonger = place === -1 ? waiting : waiting.slice(0, place);
  const building = builds.filter(({ state }) => state === 'building');
  const ahead = [...building, ...waitingLonger].filter(({ areas }) =>
    hasSharedArea(areas, own.areas)
  );
  return ahead.map(build => build.ticketNumber);
}

export function writeWaitText(ticketNumber: number, ahead: number[]): string {
  const tickets = ahead.map(number => `#${number}`).join(', ');
  return [
    `Do not build #${ticketNumber} yet. These open tickets change the same area: ${tickets}.`,
    'The harness wakes this chat when you can build. Until then, change no code.',
  ].join('\n');
}

export function writeStartText(ticketNumber: number): string {
  return `#${ticketNumber} can be built now.`;
}

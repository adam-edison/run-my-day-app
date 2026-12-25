import { openAppCopy } from './app-copy';
import { removeLeftoverContainers } from './containers';
import {
  listStreamChoices,
  parseStreamNumber,
  type Harness,
  type HeldTicket,
} from './harness.domain';
import { HarnessError } from './harness.error';
import { findOwnPlace, readPlaces } from './place-store';
import { listHeldTickets, withProgressStore } from './progress-store';
import { findWorkFolder } from './stream-clones';
import type { StreamPlace } from './stream-place.domain';

export async function openStreamApp(
  harness: Harness,
  streamText: string | undefined
): Promise<string> {
  const places = readPlaces(harness);
  const streams = places.map(place => place.stream);
  const stream =
    streamText === undefined
      ? findOwnPlace(harness)?.stream
      : parseStreamNumber(streamText, streams);
  const place = places.find(listed => listed.stream === stream);

  if (place === undefined) {
    throw new HarnessError(`Name the stream of the app to open: ${listStreamChoices(streams)}.`);
  }

  const heldTickets = withProgressStore(harness.databasePath, listHeldTickets);
  const held = heldTickets.find(ticket => ticket.stream === stream);

  if (held === undefined) {
    throw new HarnessError(`Stream ${place.stream} is free, so it has no app to open.`);
  }

  const address = await openHeldApp(harness, held, place);
  return `The app of #${held.ticketNumber} is open at ${address}`;
}

export async function openHeldApp(
  harness: Harness,
  held: HeldTicket,
  place: StreamPlace
): Promise<string> {
  const folder = await findWorkFolder(harness, held);
  await removeLeftoverContainers(harness, place.computer);
  return openAppCopy(harness, place, folder);
}

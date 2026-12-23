import type { Harness } from '../../../harness/harness.domain';
import { startHarness } from '../../../harness/start-harness';
import type { StreamNumbers } from '../../../harness/stream-place.domain';
import { createHarness, printTickets } from './harness';

export async function startWithTickets(
  titles: Record<number, string>,
  streams: StreamNumbers
): Promise<Harness> {
  const tickets = printTickets(titles);
  const harness = await createHarness(tickets, streams);
  await startHarness(harness);
  return harness;
}

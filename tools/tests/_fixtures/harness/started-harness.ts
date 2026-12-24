import type { Harness } from '../../../harness/harness.domain';
import { startHarness } from '../../../harness/start-harness';
import type { StreamNumbers } from '../../../harness/stream-place.domain';
import { createHarness } from './harness';
import { makeBuildOrder } from './project-items';

export async function startWithTickets(
  titles: Record<number, string>,
  streams: StreamNumbers
): Promise<Harness> {
  const tickets = makeBuildOrder(titles);
  const harness = await createHarness(tickets, streams);
  await startHarness(harness);
  return harness;
}

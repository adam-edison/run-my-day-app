import type { Harness } from '../../../harness/harness.domain';
import { startHarness } from '../../../harness/start-harness';
import type { StreamNumbers } from '../../../harness/stream-place.domain';
import { changeFakeSession, createHarness, listFakeSessions } from './harness';
import { makeBuildOrder, makeProjectItem } from './project-items';

export async function startWithTickets(
  titles: Record<number, string>,
  streams: StreamNumbers
): Promise<Harness> {
  const tickets = makeBuildOrder(titles);
  const harness = await createHarness(tickets, streams);
  await startHarness(harness);
  return harness;
}

export async function startIdleTickets(areas: Record<number, string[]>): Promise<Harness> {
  const items = Object.entries(areas).map(([number, labels]) =>
    makeProjectItem({
      number: Number(number),
      title: `Ticket ${number}`,
      status: 'Todo',
      milestone: '3. Alpha 0',
      labels,
    })
  );
  const harness = await createHarness(items);
  await startHarness(harness);
  const sessions = await listFakeSessions(harness);

  for (const { name } of sessions) {
    await changeFakeSession(harness, name, { state: 'done', startedAt: 0 });
  }

  return harness;
}

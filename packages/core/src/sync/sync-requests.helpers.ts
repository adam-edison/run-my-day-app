import type { SendOutcome, SyncApis } from './sync.domain';

export async function sendFirstEntry(
  { outbox, syncServer }: SyncApis,
  signal: AbortSignal
): Promise<SendOutcome> {
  const [entry] = await outbox.readQueuedEntries();

  if (entry === undefined) {
    return 'empty';
  }

  const result = await syncServer.sendEntry(entry, signal);

  if (result.type === 'sessionRejected') {
    return 'sessionRejected';
  }

  if (result.type === 'refused') {
    await outbox.refuseEntry(entry, result.rejection);
    return 'refused';
  }

  await outbox.removeEntry(entry);
  return entry.change.type === 'saveRunningDevice' ? 'runsSent' : 'sent';
}

export async function refreshRuns({ syncServer }: SyncApis, signal: AbortSignal): Promise<void> {
  await syncServer.refreshRuns(signal);
}

export function refreshDevice({ syncServer }: SyncApis, signal: AbortSignal): Promise<void> {
  return syncServer.refresh(signal);
}

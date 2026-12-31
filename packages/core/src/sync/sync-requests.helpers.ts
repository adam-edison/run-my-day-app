import type { CopyReplacement, SendOutcome, SyncApis, SyncReads } from './sync.domain';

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
  return entry.change.type === 'saveRunningDevice' ? 'runsSent' : result.type;
}

export async function refreshOutdated(
  { syncServer }: SyncApis,
  { copy, runs }: SyncReads,
  signal: AbortSignal
): Promise<CopyReplacement> {
  const [replacement = 'replaced'] = await Promise.all([
    copy ? syncServer.refresh(signal) : undefined,
    runs ? syncServer.refreshRuns(signal) : undefined,
  ]);
  return replacement;
}

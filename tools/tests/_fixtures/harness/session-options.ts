import type { Harness } from '../../../harness/harness.domain';
import type { SessionOptions } from '../../../harness/stream-session.domain';
import { listFakeSessions, type ListedFakeSession } from './harness';

export function chooseSessionOptions(harness: Harness, sessions: SessionOptions): Harness {
  return { ...harness, settings: { ...harness.settings, sessions } };
}

export async function listRunningFakeSessions(harness: Harness): Promise<ListedFakeSession[]> {
  const sessions = await listFakeSessions(harness);
  return sessions.filter(({ pid }) => pid !== undefined);
}

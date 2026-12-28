import type { SyncSnapshot } from './sync-actor.domain';
import type { SyncPhase, SyncState } from './sync.domain';

const phases: SyncPhase[] = ['sending', 'refreshing', 'waiting', 'signedOut', 'idle'];

export function toSyncState(snapshot: SyncSnapshot): SyncState {
  const phase = phases.find(candidate => snapshot.matches(candidate)) ?? 'idle';
  return { phase, isOffline: snapshot.context.isOffline };
}

import type { SyncSnapshot } from './sync-actor.domain';
import type { SyncPhase, SyncState } from './sync.domain';

const phases: SyncPhase[] = ['sending', 'refreshing', 'waiting', 'signedOut', 'idle'];

export function toSyncState(snapshot: SyncSnapshot): SyncState {
  const settled = snapshot.matches('refreshingRuns') ? 'refreshing' : 'idle';
  const phase = phases.find(candidate => snapshot.matches(candidate)) ?? settled;
  return { phase, isOffline: snapshot.context.isOffline };
}

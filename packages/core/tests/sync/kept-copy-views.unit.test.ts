import { describe, expect, it } from 'vitest';

import { toKeptCopy } from '../../src/sync/kept-copy.helpers';
import { toSavedRoutine, toView } from '../_fixtures/routine/routine-views';

describe('server copy with a refused routine that has a task view', () => {
  it('keeps the device version while the server has the view, and takes the server version once the view is deleted', () => {
    const chores = toView('Chores');
    const morning = toSavedRoutine('Morning routine', []);
    const deviceMorning = { ...morning, entries: toSavedRoutine('', [chores]).entries };
    const noOthers = {
      labels: [],
      ownSounds: [],
      tasks: [],
      playlists: [],
      playedTracks: [],
      blocks: [],
    };
    const device = { ...noOthers, routines: [deviceMorning], taskViews: [chores] };
    const server = { ...noOthers, routines: [morning], taskViews: [chores] };
    const serverWithoutView = { ...server, taskViews: [] };

    const kept = toKeptCopy(server, device, [morning.id]);
    const keptWithoutView = toKeptCopy(serverWithoutView, device, [morning.id]);

    expect(kept.routines).toEqual([deviceMorning]);
    expect(keptWithoutView.routines).toEqual([morning]);
  });
});

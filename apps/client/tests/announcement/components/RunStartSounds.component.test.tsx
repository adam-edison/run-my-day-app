import type { StartSound } from '@run-my-day/core/task';
import { screen, waitFor } from '@testing-library/react-native';

import { OwnSoundApiFake } from '../../_fakes/own-sound/own-sound-api.fake';
import { StepTracksFake } from '../../_fakes/own-sound/step-tracks.fake';
import { toCatalogTrack } from '../../_fixtures/music-library/catalog-track';
import { toSongTrack, whistleId } from '../../_fixtures/own-sound/sound-pages';
import { openSoundingRun } from '../../_fixtures/own-sound/sounding-run';

const whistle: StartSound = { id: 'item-1', type: 'ownSound', ownSoundId: whistleId };
const kettle: StartSound = { id: 'item-2', type: 'track', track: toSongTrack('Slow Kettle') };
const kettleFile = toCatalogTrack('kettle.mp3', { lengthInSeconds: 200 });
const ownWhistle = { id: whistleId, createdAt: '2026-12-31T08:00:00.000Z', name: 'Whistle' };

describe('the sounds of a step in a run', () => {
  it('plays your own sound, and then the first 6 seconds of a track', async () => {
    const ownSoundApi = new OwnSoundApiFake([{ ...ownWhistle, fileMilliseconds: 800 }]);
    const stepTracks = new StepTracksFake({ 'Slow Kettle': kettleFile });

    const player = await openSoundingRun([whistle, kettle], { ownSoundApi, stepTracks });

    await waitFor(() => expect(player.plan.sounds).toHaveLength(3));
    const [first, second] = player.plan.sounds;
    expect(first).toMatchObject({ sound: whistle });
    expect(second).toMatchObject({ sound: kettle });
    expect(first!.endsAt - first!.startsAt).toBe(800);
    expect(second!.startsAt).toBe(first!.endsAt);
    expect(second!.endsAt - second!.startsAt).toBe(6000);
  });

  it('skips a sound that is not on this device', async () => {
    const ownSoundApi = new OwnSoundApiFake([{ ...ownWhistle, fileMilliseconds: null }]);
    const stepTracks = new StepTracksFake({ 'Slow Kettle': kettleFile });

    const player = await openSoundingRun([whistle, kettle], { ownSoundApi, stepTracks });

    await waitFor(() => expect(player.plan.sounds).toHaveLength(2));
    expect(player.plan.sounds[0]).toMatchObject({ sound: kettle });
  });

  it('shows a message when you refuse the folder of a track', async () => {
    const stepTracks = new StepTracksFake({ 'Slow Kettle': kettleFile }, ['refused']);

    await openSoundingRun([kettle], { stepTracks });

    expect(
      await screen.findByText(
        'Run My Day needs access to your music folder. Press play again, and allow it.'
      )
    ).toBeOnTheScreen();
  });
});

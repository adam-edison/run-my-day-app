import { z } from 'zod';

import { type Playlist, playlistTrackSchema } from '../playlist/playlist.domain';

const alreadyPlayingSchema = z.strictObject({ type: z.literal('alreadyPlaying') });

const silenceSchema = z.strictObject({ type: z.literal('silence') });

const playlistMusicSchema = z.strictObject({
  type: z.literal('playlist'),
  playlistId: z.uuid(),
});

const trackMusicSchema = z.strictObject({ type: z.literal('track'), track: playlistTrackSchema });

export const routineMusicSchema = z.discriminatedUnion('type', [
  alreadyPlayingSchema,
  silenceSchema,
  playlistMusicSchema,
]);

export const stepMusicSchema = z.discriminatedUnion('type', [
  alreadyPlayingSchema,
  silenceSchema,
  playlistMusicSchema,
  trackMusicSchema,
]);

export const stepMusicValueSchema = z.discriminatedUnion('type', [
  alreadyPlayingSchema,
  silenceSchema,
  z.strictObject({ type: z.literal('playlist'), name: z.string() }),
  z.strictObject({ type: z.literal('track'), title: z.string() }),
]);

export type NamedPlaylist = Pick<Playlist, 'id' | 'name'>;

export type RoutineMusic = z.infer<typeof routineMusicSchema>;

export type StepMusic = z.infer<typeof stepMusicSchema>;

export type StepMusicValue = z.infer<typeof stepMusicValueSchema>;

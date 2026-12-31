import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';

export const LARGEST_VOLUME = 100;

const defaultSoundNames = [
  'correct',
  'toast',
  'success',
  'phone',
  'wineGlass',
  'gameChime',
  'chime',
  'swiftGesture',
  'emergence',
  'magic',
] as const;

export const defaultSoundNameSchema = z.enum(defaultSoundNames);

const volumeSchema = z.int().min(0).max(LARGEST_VOLUME);

export const defaultSoundSettingsSchema = z.strictObject({
  sound: defaultSoundNameSchema.catch('correct'),
  volume: volumeSchema.catch(LARGEST_VOLUME),
});

export const saveDefaultSoundRequestSchema = z.union([
  z.strictObject({ sound: defaultSoundNameSchema, ...changeIdShape }),
  z.strictObject({ volume: volumeSchema, ...changeIdShape }),
]);

export type DefaultSoundName = z.infer<typeof defaultSoundNameSchema>;

export type DefaultSoundSettings = z.infer<typeof defaultSoundSettingsSchema>;

export type SaveDefaultSoundRequest = z.infer<typeof saveDefaultSoundRequestSchema>;

export interface DefaultSound {
  name: DefaultSoundName;
  label: string;
  address: string;
  milliseconds: number;
}

export interface DecodedSound {
  channels: Float32Array[];
  samplesPerSecond: number;
}

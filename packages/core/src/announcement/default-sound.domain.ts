import { z } from 'zod';

import { changeIdShape } from '../change/change-id.domain';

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

export const defaultSoundSettingsSchema = z.strictObject({
  sound: defaultSoundNameSchema.catch('correct'),
});

export const saveDefaultSoundRequestSchema = z.strictObject({
  sound: defaultSoundNameSchema,
  ...changeIdShape,
});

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

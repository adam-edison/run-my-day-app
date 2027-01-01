import { z } from 'zod';

export const startSoundNameSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('announcement') }),
  z.strictObject({ type: z.literal('vibration') }),
  z.strictObject({ type: z.literal('sound'), name: z.string() }),
]);

export type StartSoundName = z.infer<typeof startSoundNameSchema>;

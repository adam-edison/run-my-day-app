import { z } from 'zod';

import { addedSecondsSchema, pauseLengthSecondsSchema } from '../activity-log/run-event.domain';

export const mediaButtonNames = [
  'playPause',
  'nextTrack',
  'previousTrack',
  'fastForward',
  'rewind',
] as const;

export const mediaActionSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('markStepDone') }),
  z.strictObject({ type: z.literal('pauseOrResume') }),
  z.strictObject({ type: z.literal('pauseForSetTime'), lengthSeconds: pauseLengthSecondsSchema }),
  z.strictObject({ type: z.literal('addTime'), lengthSeconds: addedSecondsSchema }),
  z.strictObject({ type: z.literal('skipStep') }),
  z.strictObject({ type: z.literal('skipTask') }),
  z.strictObject({ type: z.literal('stopRun') }),
  z.strictObject({ type: z.literal('toggleScreenOn') }),
  z.strictObject({ type: z.literal('doNothing') }),
]);

export const mediaButtonsSchema = z.strictObject({
  playPause: mediaActionSchema,
  nextTrack: mediaActionSchema,
  previousTrack: mediaActionSchema,
  fastForward: mediaActionSchema,
  rewind: mediaActionSchema,
});

export const saveMediaButtonRequestSchema = z.strictObject({
  button: z.enum(mediaButtonNames),
  action: mediaActionSchema,
});

export type MediaButtonName = (typeof mediaButtonNames)[number];

export type MediaAction = z.infer<typeof mediaActionSchema>;

export type MediaButtons = z.infer<typeof mediaButtonsSchema>;

export type SaveMediaButtonRequest = z.infer<typeof saveMediaButtonRequestSchema>;

export const firstMediaButtons: MediaButtons = {
  playPause: { type: 'pauseOrResume' },
  nextTrack: { type: 'markStepDone' },
  previousTrack: { type: 'addTime', lengthSeconds: 60 },
  fastForward: { type: 'skipStep' },
  rewind: { type: 'doNothing' },
};

export type TimedActionType = Extract<MediaAction, { lengthSeconds: number }>['type'];

export type UntimedActionType = Exclude<MediaAction['type'], TimedActionType | 'pauseOrResume'>;

export interface RunNotification {
  title: string;
  text: string;
  lengthSeconds: number;
  playedSeconds: number;
}

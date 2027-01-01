import { z } from 'zod';

import { startSoundNameSchema } from '../own-sound/start-sound-name.domain';
import { stepMusicValueSchema } from '../run-music/music-setting.domain';
import { stepLoopCountSchema, timeSpentSecondsSchema } from '../task/step-limits.domain';
import { stepStatusSchema } from '../task/task.domain';
import { eventFieldsSchema } from './event-fields.domain';

const taskTitleValueSchema = z.string().min(1);
const stepEstimateValueSchema = z.int().positive();
const startSoundNamesSchema = z.array(startSoundNameSchema);

const stepEventFieldsSchema = eventFieldsSchema.extend({ itemType: z.literal('step') });

const finishedLoopsValueSchema = z.int().min(0);

export const stepLoopEndedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('loopEnded'),
  changes: z.strictObject({
    finishedLoops: z.strictObject({ old: finishedLoopsValueSchema, new: finishedLoopsValueSchema }),
    loopTotal: z.int().positive(),
    timeSpentSeconds: timeSpentSecondsSchema,
    status: z.strictObject({ old: stepStatusSchema, new: stepStatusSchema }).optional(),
  }),
});

export const stepAddedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({
    title: z.strictObject({ old: z.null(), new: taskTitleValueSchema }),
    estimateSeconds: z.strictObject({ old: z.null(), new: stepEstimateValueSchema }),
    loopCount: z.strictObject({ old: z.null(), new: stepLoopCountSchema }),
    waitForDone: z.strictObject({ old: z.null(), new: z.boolean() }),
    announcesStart: z.strictObject({ old: z.null(), new: z.boolean() }).optional(),
    startSounds: z.strictObject({ old: z.null(), new: startSoundNamesSchema }).optional(),
    music: z.strictObject({ old: z.null(), new: stepMusicValueSchema }).optional(),
    runsInBackground: z.strictObject({ old: z.null(), new: z.boolean() }).optional(),
  }),
});

export const stepDeletedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    title: z.strictObject({ old: taskTitleValueSchema, new: z.null() }),
    estimateSeconds: z.strictObject({ old: stepEstimateValueSchema, new: z.null() }),
    loopCount: z.strictObject({ old: stepLoopCountSchema, new: z.null() }),
    waitForDone: z.strictObject({ old: z.boolean(), new: z.null() }),
    announcesStart: z.strictObject({ old: z.boolean(), new: z.null() }).optional(),
    startSounds: z.strictObject({ old: startSoundNamesSchema, new: z.null() }).optional(),
    music: z.strictObject({ old: stepMusicValueSchema, new: z.null() }).optional(),
    runsInBackground: z.strictObject({ old: z.boolean(), new: z.null() }).optional(),
  }),
});

export const stepEditedEventSchema = stepEventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      title: z.strictObject({ old: taskTitleValueSchema, new: taskTitleValueSchema }).optional(),
      estimateSeconds: z
        .strictObject({ old: stepEstimateValueSchema, new: stepEstimateValueSchema })
        .optional(),
      loopCount: z.strictObject({ old: stepLoopCountSchema, new: stepLoopCountSchema }).optional(),
      waitForDone: z.strictObject({ old: z.boolean(), new: z.boolean() }).optional(),
      announcesStart: z.strictObject({ old: z.boolean(), new: z.boolean() }).optional(),
      startSounds: z
        .strictObject({ old: startSoundNamesSchema, new: startSoundNamesSchema })
        .optional(),
      music: z.strictObject({ old: stepMusicValueSchema, new: stepMusicValueSchema }).optional(),
      runsInBackground: z.strictObject({ old: z.boolean(), new: z.boolean() }).optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

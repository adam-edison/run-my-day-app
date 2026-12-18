import { z } from 'zod';

import { stepLoopCountSchema } from '../task/step-limits.domain';

const eventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemType: z.literal('task'),
  itemId: z.uuid(),
});

const groupEventFieldsSchema = eventFieldsSchema.extend({ itemType: z.literal('group') });
const groupNameValueSchema = z.string().min(1);
const groupLoopCountValueSchema = stepLoopCountSchema;

export const groupAddedEventSchema = groupEventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({
    name: z.strictObject({ old: z.null(), new: groupNameValueSchema }),
    loopCount: z.strictObject({ old: z.null(), new: groupLoopCountValueSchema }),
  }),
});

export const groupDeletedEventSchema = groupEventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({
    name: z.strictObject({ old: groupNameValueSchema, new: z.null() }),
    loopCount: z.strictObject({ old: groupLoopCountValueSchema, new: z.null() }),
  }),
});

export const groupEditedEventSchema = groupEventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z
    .strictObject({
      name: z.strictObject({ old: groupNameValueSchema, new: groupNameValueSchema }).optional(),
      loopCount: z
        .strictObject({ old: groupLoopCountValueSchema, new: groupLoopCountValueSchema })
        .optional(),
    })
    .refine(changes => Object.keys(changes).length > 0, 'An edit changes at least one field.'),
});

import { z } from 'zod';

const routineEventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemType: z.literal('routine'),
  itemId: z.uuid(),
});

export const routineArchivedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('archived'),
  changes: z.strictObject({
    isArchived: z.strictObject({ old: z.literal(false), new: z.literal(true) }),
  }),
});

export const routineRestoredEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('restored'),
  changes: z.strictObject({
    isArchived: z.strictObject({ old: z.literal(true), new: z.literal(false) }),
  }),
});

export const routineRunPausedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runPaused'),
  changes: z.strictObject({}),
});

export const routineRunResumedEventSchema = routineEventFieldsSchema.extend({
  eventType: z.literal('runResumed'),
  changes: z.strictObject({}),
});

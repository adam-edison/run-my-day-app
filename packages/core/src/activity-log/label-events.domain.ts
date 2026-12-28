import { z } from 'zod';

import { labelKindSchema } from '../label/label.domain';
import { eventFieldsSchema } from './event-fields.domain';

const labelNameValueSchema = z.string().min(1);

const labelEventFieldsSchema = eventFieldsSchema.extend({ itemType: labelKindSchema });

export const labelAddedEventSchema = labelEventFieldsSchema.extend({
  eventType: z.literal('added'),
  changes: z.strictObject({ name: z.strictObject({ old: z.null(), new: labelNameValueSchema }) }),
});

export const labelEditedEventSchema = labelEventFieldsSchema.extend({
  eventType: z.literal('edited'),
  changes: z.strictObject({
    name: z.strictObject({ old: labelNameValueSchema, new: labelNameValueSchema }),
  }),
});

export const labelDeletedEventSchema = labelEventFieldsSchema.extend({
  eventType: z.literal('deleted'),
  changes: z.strictObject({ name: z.strictObject({ old: labelNameValueSchema, new: z.null() }) }),
});

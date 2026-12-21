import { z } from 'zod';

export const eventFieldsSchema = z.strictObject({
  occurredAt: z.iso.datetime(),
  itemType: z.literal('task'),
  itemId: z.uuid(),
});

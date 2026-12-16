import { z } from 'zod';

import type { CalendarCallbackQuery } from './calendar.domain';

const callbackQuerySchema = z.looseObject({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
});

export function parseCallbackQuery(query: unknown): CalendarCallbackQuery {
  const parsed = callbackQuerySchema.safeParse(query);
  return parsed.success ? parsed.data : {};
}

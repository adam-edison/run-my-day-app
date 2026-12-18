import { z } from 'zod';

const routineNameSchema = z.string();

const routineNamesSchema = z.array(routineNameSchema);

const routineRefusalDataSchema = z.object({ routineNames: routineNamesSchema });

export function toTooLongRoutineNames(data: unknown): string[] {
  return routineRefusalDataSchema.safeParse(data).data?.routineNames ?? [];
}

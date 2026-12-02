import { z } from 'zod';

const MAX_PORT = 65_535;

export const portSchema = z.coerce.number().int().min(1).max(MAX_PORT);

export const requiredTextSchema = z.string().min(1);

export function parseSettings<Schema extends z.ZodType>(
  schema: Schema,
  env: NodeJS.ProcessEnv
): z.infer<Schema> {
  const result = schema.safeParse(env);

  if (!result.success) {
    const details = z.prettifyError(result.error);
    throw new Error(`Invalid server settings:\n${details}`);
  }

  return result.data;
}

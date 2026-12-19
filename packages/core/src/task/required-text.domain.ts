import { z } from 'zod';

export function createRequiredTextSchemas(fieldWord: string) {
  const canonical = z
    .string()
    .min(1, `Enter a ${fieldWord}.`)
    .refine(
      text => !text.includes('\0'),
      `Remove the unsupported character from the ${fieldWord}.`
    );
  const stored = canonical.refine(text => text === text.trim(), 'Remove surrounding whitespace.');
  const request = z.string().trim().pipe(canonical);
  return { stored, request };
}

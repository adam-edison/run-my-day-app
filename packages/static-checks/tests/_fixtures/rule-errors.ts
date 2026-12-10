import type { ErrorLocation } from './rule-errors.domain';

export function createLocatedErrorBuilder(messageId: string) {
  return ({ line, column }: ErrorLocation) => ({ messageId, line, column });
}

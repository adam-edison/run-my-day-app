import { fromAttempt } from '../screen/attempt.helpers';
import { createRequiredTextSchemas } from '../task/required-text.domain';
import type { CreateNamedItem, NameCaptureEvent, NameCaptureRequest } from './name-capture.domain';

const nameSchema = createRequiredTextSchemas('name').request;

export function isNameInvalid(name: string): boolean {
  return !nameSchema.safeParse(name).success;
}

export function toNameCaptureRequest(name: string, operationId: string): NameCaptureRequest {
  return { name: nameSchema.parse(name), operationId };
}

export function withoutAddedText(text: string, addedText: string): string {
  return text.startsWith(addedText) ? text.slice(addedText.length) : text;
}

export function readNameError(name: string): string {
  const parsed = nameSchema.safeParse(name);
  return parsed.error?.issues[0]?.message ?? 'Enter a valid name.';
}

export function createNameCaptureRequest(createItem: CreateNamedItem) {
  return fromAttempt<NameCaptureEvent, NameCaptureRequest>((request, signal) =>
    attemptCreation(createItem, request, signal)
  );
}

async function attemptCreation(
  createItem: CreateNamedItem,
  request: NameCaptureRequest,
  signal: AbortSignal
): Promise<NameCaptureEvent> {
  try {
    const result = await createItem(request, signal);

    if (result.type === 'rejected') {
      return { type: 'saveRefused', rejection: result.rejection };
    }

    return result.type === 'created' ? { type: 'saved', id: result.id } : result;
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

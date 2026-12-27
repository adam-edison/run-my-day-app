import type { DeviceClientInput } from './device-data.domain';

export async function startCreation(
  { deviceLoader, ids, clock }: DeviceClientInput,
  input: { name: string; operationId?: string | undefined }
) {
  const { store } = await deviceLoader.whenOpen();
  const id = input.operationId ?? ids.createId();
  const createdAt = clock.now().toISOString();
  return {
    store,
    request: { ...input, operationId: id },
    item: { id, createdAt, name: input.name, isArchived: false, entries: [] },
  };
}

export function hasUniqueStepIds(steps: { id?: string | undefined }[]): boolean {
  const ids = steps.flatMap(({ id }) => (id === undefined ? [] : [id]));
  return new Set(ids).size === ids.length;
}

import type { RequiredFields } from './form.domain';

export function findEmptyFieldMessage(fields: RequiredFields): string | null {
  const labels = Object.keys(fields);
  const emptyLabels = labels.filter(label => fields[label] === '');

  if (emptyLabels.length === 0) {
    return null;
  }

  const labelList = emptyLabels.join(', ');
  return `Fill in: ${labelList}`;
}

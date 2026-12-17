const REFUSED_OFFLINE_CHANGE = 'The server refused a change made on this device, so it was undone.';

export function toRecordedRefusalMessage(
  refusal: string | null,
  reasons: Readonly<Record<string, string>>
): string | null {
  if (refusal === null) {
    return null;
  }

  const reason = reasons[refusal];
  return reason === undefined ? REFUSED_OFFLINE_CHANGE : `${REFUSED_OFFLINE_CHANGE} ${reason}`;
}

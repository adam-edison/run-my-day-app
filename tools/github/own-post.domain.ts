const OWN_POST_MARKER = '<!-- run-my-day-harness -->';

export function markOwnPost(text: string): string {
  return `${removeOwnPostMarker(text)}\n\n${OWN_POST_MARKER}`;
}

export function removeOwnPostMarker(text: string): string {
  return text.replaceAll(OWN_POST_MARKER, '').trim();
}

export function isOwnPost(text: string): boolean {
  return text.includes(OWN_POST_MARKER);
}

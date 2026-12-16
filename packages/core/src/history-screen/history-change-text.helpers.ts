const separator = ' · ';
const noBreakSpace = ' ';

export function toUnbrokenChangeText(change: string): string {
  const parts = change.split(separator).map(part => part.replaceAll(' ', noBreakSpace));
  return parts.join(`${noBreakSpace}· `);
}

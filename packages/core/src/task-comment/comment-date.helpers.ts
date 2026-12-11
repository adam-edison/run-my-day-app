export function toCommentDateText(createdAt: string, timeZone?: string): string {
  const format = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone,
  });
  return format.format(new Date(createdAt));
}

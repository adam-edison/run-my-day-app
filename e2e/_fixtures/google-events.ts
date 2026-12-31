const MILLISECONDS_PER_MINUTE = 60_000;

export function toGoogleEvent(
  summary: string,
  { fromMinutes, toMinutes }: { fromMinutes: number; toMinutes: number }
) {
  const now = Date.now();
  const [startsAt, endsAt] = [fromMinutes, toMinutes].map(minutes =>
    new Date(now + minutes * MILLISECONDS_PER_MINUTE).toISOString()
  );
  return {
    id: `event-${fromMinutes}`,
    status: 'confirmed',
    summary,
    start: { dateTime: startsAt },
    end: { dateTime: endsAt },
  };
}

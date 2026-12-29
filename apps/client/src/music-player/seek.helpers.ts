const SECONDS_PER_MOVE = 5;

const KEY_MOVES: Partial<Record<string, number>> = {
  ArrowRight: SECONDS_PER_MOVE,
  ArrowUp: SECONDS_PER_MOVE,
  ArrowLeft: -SECONDS_PER_MOVE,
  ArrowDown: -SECONDS_PER_MOVE,
  Home: -Infinity,
  End: Infinity,
};

const ACTION_MOVES: Partial<Record<string, number>> = {
  increment: SECONDS_PER_MOVE,
  decrement: -SECONDS_PER_MOVE,
};

export function toKeyMove(key: string): number {
  return KEY_MOVES[key] ?? 0;
}

export function toActionMove(actionName: string): number {
  return ACTION_MOVES[actionName] ?? 0;
}

export function toPlaceInTrack(seconds: number, lengthInSeconds: number): number {
  const afterStart = Math.max(seconds, 0);
  return Math.min(afterStart, lengthInSeconds);
}

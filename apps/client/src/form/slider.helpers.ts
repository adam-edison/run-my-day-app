const VALUE_PER_MOVE = 5;

const KEY_MOVES: Partial<Record<string, number>> = {
  ArrowRight: VALUE_PER_MOVE,
  ArrowUp: VALUE_PER_MOVE,
  ArrowLeft: -VALUE_PER_MOVE,
  ArrowDown: -VALUE_PER_MOVE,
  Home: -Infinity,
  End: Infinity,
};

const ACTION_MOVES: Partial<Record<string, number>> = {
  increment: VALUE_PER_MOVE,
  decrement: -VALUE_PER_MOVE,
};

export function toKeyMove(key: string): number {
  return KEY_MOVES[key] ?? 0;
}

export function toActionMove(actionName: string): number {
  return ACTION_MOVES[actionName] ?? 0;
}

export function toSliderValue(value: number, largestValue: number): number {
  const atLeastZero = Math.max(value, 0);
  return Math.min(atLeastZero, largestValue);
}

const DECIMAL_PLACES = 6;

export function toStoredNumber(shownNumber: number, scale: number): number {
  return withoutFloatError(shownNumber * scale);
}

export function toShownNumber(storedNumber: number, scale: number): number {
  return withoutFloatError(storedNumber / scale);
}

function withoutFloatError(value: number): number {
  const rounded = value.toFixed(DECIMAL_PLACES);
  return Number(rounded);
}

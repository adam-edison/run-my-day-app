const MAX_DIGITS = 9;

export function appendLoopCountDigit(digits: string, digit: string): string {
  const isLeadingZero = digits === '' && digit === '0';
  const isFull = digits.length === MAX_DIGITS;

  if (isLeadingZero || isFull) {
    return digits;
  }

  return digits + digit;
}

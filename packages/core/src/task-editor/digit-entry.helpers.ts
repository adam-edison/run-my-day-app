export function appendDigit(digits: string, digit: string, maxDigits: number): string {
  const isLeadingZero = digits === '' && digit === '0';
  const isFull = digits.length === maxDigits;

  if (isLeadingZero || isFull) {
    return digits;
  }

  return digits + digit;
}

export function deleteLastDigit(digits: string): string {
  return digits.slice(0, -1);
}

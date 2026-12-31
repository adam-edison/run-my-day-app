const wholeNumberPattern = /^\d+$/;

export function isWholeNumberBetween(text: string, least: number, most: number): boolean {
  const number = Number(text);
  return wholeNumberPattern.test(text) && number >= least && number <= most;
}

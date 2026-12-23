export function quoteForShell(text: string): string {
  return `'${text.replaceAll("'", `'\\''`)}'`;
}

export function quoteWords(words: string[]): string {
  return words.map(quoteForShell).join(' ');
}

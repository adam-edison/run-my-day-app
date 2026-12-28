export const ROWS_PER_READ = 500;

export function readInPages<Row>(readPage: (offset: number) => Row[]): Row[] {
  const rows: Row[] = [];
  let page: Row[];

  do {
    page = readPage(rows.length);
    rows.push(...page);
  } while (page.length === ROWS_PER_READ);

  return rows;
}

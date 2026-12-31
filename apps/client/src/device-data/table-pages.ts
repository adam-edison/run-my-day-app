const ROWS_PER_INSERT = 50;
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

export function toPages<Row>(rows: Row[]): Row[][] {
  const pageCount = Math.ceil(rows.length / ROWS_PER_INSERT);
  return Array.from({ length: pageCount }, (_, page) =>
    rows.slice(page * ROWS_PER_INSERT, (page + 1) * ROWS_PER_INSERT)
  );
}

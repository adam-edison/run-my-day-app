const NEW_FORMAT = /^(\d{14}_[^/]+\/(migration\.sql|snapshot\.json)|migrations\.(js|d\.ts))$/;
const IMPORT_LINE = /import (?<variable>m\d+) from '\.\/(?<folder>[^/]+)\/migration\.sql';/g;
const LIST_LINE = /['"](?<folder>\d{14}_[^'"]+)['"]: (?<variable>m\d+)/g;

export function findOldFormatProblems(files: string[], generateCommand: string): string[] {
  return files
    .filter(file => !NEW_FORMAT.test(file))
    .map(
      file =>
        `${file} is in the old format of Drizzle 0.45. Save the SQL that you wrote by hand, and ` +
        `delete the file. Run "${generateCommand}" to make the change again, and add the saved ` +
        `SQL to the new file. When no table changed, run "${generateCommand} -- --custom".`
    );
}

export function findMigrationListProblems(folders: string[], listText: string): string[] {
  const imports = readLines(listText, IMPORT_LINE);
  const entries = readLines(listText, LIST_LINE);

  return folders
    .filter(folder => {
      const [entry, ...otherEntries] = entries.filter(line => line.folder === folder);
      const sources = imports.filter(line => line.variable === entry?.variable);
      return otherEntries.length > 0 || sources.length !== 1 || sources[0]?.folder !== folder;
    })
    .map(
      folder =>
        `migrations.js does not list ${folder} exactly once. Run "npm exec ` +
        '--workspace @run-my-day/client -- drizzle-kit up" to write the list again.'
    );
}

function readLines(text: string, line: RegExp): { variable?: string; folder?: string }[] {
  return [...text.matchAll(line)].map(match => ({ ...match.groups }));
}

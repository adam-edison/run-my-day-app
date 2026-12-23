import { quoteForShell } from './shell-text.domain';

const LIST_FILES = 'git ls-files --cached --others --exclude-standard -z';
const KEEP_EXISTING = `perl -0 -ne 'chomp; print "$_\\0" if -e || -l'`;
const PACK_FILES = 'COPYFILE_DISABLE=1 tar --no-xattrs --null -cf - -T -';

export function writeFilePacking(folder: string): string {
  return `(cd ${quoteForShell(folder)} && ${LIST_FILES} | ${KEEP_EXISTING} | ${PACK_FILES})`;
}

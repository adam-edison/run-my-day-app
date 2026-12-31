import { toArchiveRegion } from '../editor/archive-region.helpers';
import { readRoutineIdRequest } from './routine-editor-autosave.helpers';

export const dialogRegion = toArchiveRegion('routineEditor', {
  archive: 'archiveRoutine',
  restore: 'restoreRoutine',
  input: readRoutineIdRequest,
  on: {
    archiveSaved: { target: 'closed', actions: 'recordArchiveSaved' },
    archiveRefused: { target: 'closed', actions: 'recordRefusal' },
    archiveUnconfirmed: { target: 'closed', actions: 'recordArchiveUnconfirmed' },
  },
});

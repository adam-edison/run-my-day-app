import { toCountText } from '@run-my-day/core/task';
import { toNotesFirstLine } from '@run-my-day/core/task-notes';
import StickyNote from 'lucide-react-native/icons/sticky-note';

import { DetailRow } from '../../layout/components/DetailRow.component';
import type { NotesRowProps } from '../notes.domain';
import { DetailIcon } from './DetailIcon.component';

export function NotesRow({ notes, commentCount, onPress }: NotesRowProps) {
  const firstLine = toNotesFirstLine(notes);

  return (
    <DetailRow
      label="Notes"
      value={firstLine === '' ? 'None' : firstLine}
      note={commentCount === null ? undefined : toCountText(commentCount, 'comment')}
      icon={<DetailIcon icon={StickyNote} />}
      arrow="dialog"
      isOneLine
      isEmpty={firstLine === ''}
      canPress
      onPress={onPress}
    />
  );
}

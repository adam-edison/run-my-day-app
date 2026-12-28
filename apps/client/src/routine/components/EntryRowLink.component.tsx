import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { Pressable } from 'react-native';

import { EntryRowContents } from '../../form/components/EntryRowContents.component';
import { entryRowContentsStyle } from '../../form/row-controls.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import type { EntryRowLinkProps } from '../routine.domain';
import { toEntryLabel, toEntryLength, toEntryName, toEntryNote } from '../routine.messages';

export function EntryRowLink({ entry, onToggle }: EntryRowLinkProps) {
  const isTask = 'task' in entry;
  const contents = (
    <EntryRowContents
      icon={isTask ? SquareCheck : RefreshCw}
      name={toEntryName(entry)}
      text={toEntryLength(entry)}
      isQuiet={toEntryNote(entry) !== null}
    />
  );

  if (onToggle !== null) {
    return (
      <Pressable tabIndex={-1} style={entryRowContentsStyle} onPress={onToggle}>
        {contents}
      </Pressable>
    );
  }

  return (
    <RowLink
      pathname={isTask ? '/tasks/[id]' : '/routines/[id]'}
      id={isTask ? entry.task.id : entry.routine.id}
      label={toEntryLabel(entry)}
      isDisabled={false}
      style={entryRowContentsStyle}
    >
      {contents}
    </RowLink>
  );
}

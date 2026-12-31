import { Link } from 'expo-router';
import ArrowRightLeft from 'lucide-react-native/icons/arrow-right-left';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import SquareCheck from 'lucide-react-native/icons/square-check';
import { Pressable } from 'react-native';

import { EntryRowContents } from '../../form/components/EntryRowContents.component';
import { entryRowContentsStyle } from '../../form/row-controls.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { toEntryKind } from '../entry-kind.helpers';
import type { EntryRowLinkProps } from '../routine.domain';
import {
  toEntryLabel,
  toEntryLength,
  toEntryName,
  toEntryNote,
  toEntryWarning,
} from '../routine.messages';

const kindIcons = { task: SquareCheck, routine: RefreshCw, view: ArrowRightLeft };

export function EntryRowLink({ entry, onToggle }: EntryRowLinkProps) {
  const contents = (
    <EntryRowContents
      icon={kindIcons[toEntryKind(entry)]}
      name={toEntryName(entry)}
      warning={toEntryWarning(entry)}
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

  if ('view' in entry) {
    return (
      <Link href={{ pathname: '/tasks', params: { view: entry.view.id } }} asChild>
        <Pressable aria-label={toEntryLabel(entry)} style={entryRowContentsStyle}>
          {contents}
        </Pressable>
      </Link>
    );
  }

  const isTask = 'task' in entry;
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

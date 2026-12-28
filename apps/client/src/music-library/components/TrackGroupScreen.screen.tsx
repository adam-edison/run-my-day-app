import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { useTrackGroup } from '../hooks/use-track-group.hook';
import type { TrackGroupScreenProps } from '../track-group.domain';
import { toGroupPlace, toMissingGroupText } from '../track-group.messages';
import { LibraryMessage } from './LibraryMessage.component';
import { TrackGroupTracks } from './TrackGroupTracks.component';

export function TrackGroupScreen({ kind }: TrackGroupScreenProps) {
  const { phase, groupName, title, group, items, trackDay, retry } = useTrackGroup(kind);
  useScreenTitle(title);
  useScreenTitleNote({ text: toGroupPlace(kind), place: 'above' });

  if (phase === 'loading' || phase === 'loadFailed') {
    return <LibraryMessage view={phase} onRetry={retry} />;
  }

  if (group === null) {
    return <PageMessage kind="empty" message={toMissingGroupText(kind, groupName)} />;
  }

  return <TrackGroupTracks title={title} group={group} items={items} trackDay={trackDay} />;
}

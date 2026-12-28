import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageList } from '../../navigation/components/PageList.component';
import { trackGroupRowHeight, type TrackGroupListProps } from '../track-group.domain';
import { libraryListNames, toNoGroupsText } from '../track-group.messages';
import { TrackGroupRow } from './TrackGroupRow.component';

export function TrackGroupList({ kind, groups, search }: TrackGroupListProps) {
  if (groups.length === 0) {
    return <PageMessage kind="empty" message={toNoGroupsText(kind)} />;
  }

  return (
    <PageList
      label={libraryListNames[kind]}
      itemHeight={trackGroupRowHeight}
      data={groups}
      scrollResetKey={search}
      keyExtractor={group => group.key}
      renderItem={(group, index) => <TrackGroupRow kind={kind} group={group} index={index} />}
    />
  );
}

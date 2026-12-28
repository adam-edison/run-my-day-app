import { MoreMenu } from '../../form/components/MoreMenu.component';
import { PageSearchLine } from '../../layout/components/PageSearchLine.component';
import { hiddenHeading } from '../../layout/layout.domain';
import { QueryMenu } from '../../list-query/components/QueryMenu.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { LibraryLineProps } from '../music-library.domain';
import { toSearchLabel } from '../track-group.messages';
import { LibraryTabs } from './LibraryTabs.component';
import { MusicFoldersItem } from './MusicFoldersItem.component';

export function LibraryLine({
  list,
  count,
  foundText,
  search,
  onSearch,
  onChooseList,
  ...menuProps
}: LibraryLineProps) {
  return (
    <>
      <PageSearchLine
        label={toSearchLabel(list)}
        search={search}
        trailing={
          list === 'track' ? (
            <QueryMenu {...menuProps} renderOtherItems={renderFoldersItem} />
          ) : (
            <MoreMenu>{renderFoldersItem}</MoreMenu>
          )
        }
        onSearch={onSearch}
      >
        <LibraryTabs list={list} count={count} onChoose={onChooseList} />
      </PageSearchLine>
      <ThemedText aria-live="polite" style={hiddenHeading}>
        {search === '' ? '' : foundText}
      </ThemedText>
    </>
  );
}

function renderFoldersItem(closeMenu: () => void) {
  return <MusicFoldersItem closeMenu={closeMenu} />;
}

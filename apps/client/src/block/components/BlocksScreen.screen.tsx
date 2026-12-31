import { toActiveBlocks, toArchivedBlocks, toFoundBlocks } from '@run-my-day/core/block';
import { useContext, useState } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { CaptureContext } from '../../navigation/capture.context';
import { ArchivedItemsLink } from '../../navigation/components/ArchivedItemsLink.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import { useBlockLists } from '../hooks/use-block-lists.hook';
import { useBlockOutlooks } from '../hooks/use-block-outlooks.hook';
import { BlockListMessage } from './BlockListMessage.component';
import { BlockRow } from './BlockRow.component';
import { BlocksLine } from './BlocksLine.component';

export function BlocksScreen() {
  const { hasFailed, moment, refresh } = useBlockLists();
  const outlooks = useBlockOutlooks(moment);
  const openCapture = useContext(CaptureContext);
  const [search, setSearch] = useState('');
  const notice = useContext(NextPageNoticeContext);
  useNoticeToast(notice);

  if (hasFailed || moment === null) {
    return <BlockListMessage phase={hasFailed ? 'loadFailed' : 'loading'} onRetry={refresh} />;
  }

  const blocks = toActiveBlocks(moment.blocks);
  const archivedCount = toArchivedBlocks(moment.blocks).length;
  const shownBlocks = toFoundBlocks(blocks, search);
  const isArchivedShown = archivedCount > 0 && search === '';
  const addAction = { title: 'Add a block', onPress: () => openCapture('block') };
  const message =
    blocks.length === 0 ? (
      <PageMessage kind="empty" message="No blocks yet." addAction={addAction} />
    ) : (
      <PageMessage kind="empty" message="No blocks match." />
    );
  const hasRows = shownBlocks.length > 0;

  return (
    <>
      <BlocksLine
        foundCount={shownBlocks.length}
        blockCount={blocks.length}
        search={search}
        onSearch={setSearch}
      />
      {hasRows || isArchivedShown ? (
        <PageList
          label="Blocks"
          itemHeight={rowMinHeight}
          data={shownBlocks}
          header={hasRows ? null : message}
          scrollResetKey={search}
          keyExtractor={block => block.id}
          renderItem={(block, index) => (
            <BlockRow block={block} outlooks={outlooks} isStriped={index % 2 === 1} />
          )}
          footer={
            isArchivedShown && (
              <ArchivedItemsLink
                href="/blocks/archived"
                name="Archived blocks"
                count={archivedCount}
                isStriped={shownBlocks.length % 2 === 1}
              />
            )
          }
        />
      ) : (
        message
      )}
    </>
  );
}

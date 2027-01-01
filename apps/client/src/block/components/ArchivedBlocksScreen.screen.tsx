import { toArchivedBlocks } from '@run-my-day/core/block';
import { useContext } from 'react';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useNoticeToast } from '../../layout/hooks/use-notice-toast.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { NextPageNoticeContext } from '../../layout/next-page-notice.context';
import { PageList } from '../../navigation/components/PageList.component';
import { blocksRoot } from '../../navigation/trail';
import { rowMinHeight } from '../../theme/theme.domain';
import { useBlockLists } from '../hooks/use-block-lists.hook';
import { useBlockOutlooks } from '../hooks/use-block-outlooks.hook';
import { BlockListMessage } from './BlockListMessage.component';
import { BlockRow } from './BlockRow.component';

export function ArchivedBlocksScreen() {
  const { hasFailed, moment, refresh } = useBlockLists();
  const outlooks = useBlockOutlooks(moment);
  useScreenTitleNote({ text: blocksRoot.name, place: 'above' });
  const notice = useContext(NextPageNoticeContext);
  useNoticeToast(notice);

  if (hasFailed || moment === null) {
    return <BlockListMessage phase={hasFailed ? 'loadFailed' : 'loading'} onRetry={refresh} />;
  }

  const blocks = toArchivedBlocks(moment.blocks);

  if (blocks.length === 0) {
    return <PageMessage kind="empty" message="No archived blocks." />;
  }

  return (
    <PageList
      label="Archived blocks"
      itemHeight={rowMinHeight}
      data={blocks}
      keyExtractor={block => block.id}
      renderItem={(block, index) => (
        <BlockRow block={block} outlooks={outlooks} isStriped={index % 2 === 1} />
      )}
    />
  );
}

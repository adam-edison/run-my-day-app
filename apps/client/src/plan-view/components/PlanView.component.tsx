import type { PlanViewPlace } from '@run-my-day/core/plan-view';
import { useState } from 'react';

import { SegmentBar } from '../../form/components/SegmentBar.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageList } from '../../navigation/components/PageList.component';
import { usePlanViewPage } from '../hooks/use-plan-view-page.hook';
import { toPlanViewItemHeight, toPlanViewItems } from '../plan-view-items.helpers';
import type { PlanViewProps } from '../plan-view.domain';
import { PLAN_VIEW_SPAN_CHOICES } from '../plan-view.messages';
import { PlanViewLine } from './PlanViewLine.component';
import { PlanViewListItem } from './PlanViewListItem.component';
import { ReadUntilNote } from './ReadUntilNote.component';

export function PlanView({ moment }: PlanViewProps) {
  const [place, setPlace] = useState<PlanViewPlace>({ span: 'day', move: 0 });
  const { span } = place;
  const page = usePlanViewPage(moment, place);
  const { title, move, emptyText, readUntilText } = page;
  const items = toPlanViewItems(page, span);

  return (
    <>
      <PlanViewLine page={page} span={span} onMove={by => setPlace({ span, move: move + by })} />
      <SegmentBar
        label="Show by"
        choices={PLAN_VIEW_SPAN_CHOICES}
        chosenValue={span}
        onChoose={chosen => setPlace({ span: chosen, move: 0 })}
      />
      <PageList
        label={title}
        itemHeight={toPlanViewItemHeight}
        data={items}
        isSticky={isDayItem}
        header={items.length === 0 && <PageMessage kind="empty" message={emptyText} />}
        footer={readUntilText !== null && <ReadUntilNote text={readUntilText} />}
        scrollResetKey={title}
        keyExtractor={item => item.key}
        renderItem={item => <PlanViewListItem item={item} />}
      />
    </>
  );
}

function isDayItem({ type }: { type: string }): boolean {
  return type === 'day';
}

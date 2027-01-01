import type { OneBlockPlace } from '@run-my-day/core/plan-view';
import { useState } from 'react';

import { SegmentBar } from '../../form/components/SegmentBar.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { PageList } from '../../navigation/components/PageList.component';
import { ReadUntilNote } from '../../plan-view/components/ReadUntilNote.component';
import { PlanArrows } from '../../task-view-plan/components/PlanArrows.component';
import { PlanCalendar } from '../../task-view-plan/components/PlanCalendar.component';
import { useOneBlockPage } from '../hooks/use-one-block-page.hook';
import { toOneBlockItemHeight, toOneBlockItems } from '../one-block-items.helpers';
import type { OneBlockPlanProps } from '../one-block-plan.domain';
import { ONE_BLOCK_SPAN_CHOICES } from '../one-block-plan.messages';
import { OneBlockListItem } from './OneBlockListItem.component';

export function OneBlockPlan({ blockId, name, moment }: OneBlockPlanProps) {
  const [place, setPlace] = useState<OneBlockPlace>({ span: 'week', move: 0, chosenDay: null });
  const { span } = place;
  const page = useOneBlockPage({ blockId, moment }, place);
  const { title, move, canMoveBack, canMoveForward, content, readUntilText } = page;
  useScreenTitle(title);
  useScreenTitleNote({ text: `Blocks › ${name}`, place: 'above' });

  return (
    <>
      <BackButton
        fallback={{ pathname: '/blocks/[id]', params: { id: blockId } }}
        end={
          <PlanArrows
            span={span}
            canMoveBack={canMoveBack}
            canMoveForward={canMoveForward}
            onMove={by => setPlace({ span, move: move + by, chosenDay: null })}
          />
        }
      />
      <SegmentBar
        label="Plan by"
        choices={ONE_BLOCK_SPAN_CHOICES}
        chosenValue={span}
        onChoose={chosen => setPlace({ span: chosen, move: 0, chosenDay: null })}
      />
      <PageList
        label="Planned work"
        itemHeight={toOneBlockItemHeight}
        data={toOneBlockItems(page)}
        header={
          content.span === 'month' && (
            <PlanCalendar
              label={title}
              weekdays={content.weekdays}
              cells={content.cells}
              cellsPerRow={content.weekdays.length}
              onChooseCell={chosenDay => setPlace({ span, move, chosenDay })}
            />
          )
        }
        footer={readUntilText !== null && <ReadUntilNote text={readUntilText} />}
        scrollResetKey={title}
        keyExtractor={item => item.key}
        renderItem={item => <OneBlockListItem item={item} />}
      />
    </>
  );
}

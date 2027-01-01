import type { PlanViewPlace } from '@run-my-day/core/plan-view';
import { useState } from 'react';
import { View } from 'react-native';

import { SegmentField } from '../../form/components/SegmentField.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { cardPadding } from '../../layout/layout.domain';
import { PageList } from '../../navigation/components/PageList.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { usePlanViewPage } from '../hooks/use-plan-view-page.hook';
import { toPlanViewItemHeight, toPlanViewItems } from '../plan-view-items.helpers';
import type { PlanViewProps } from '../plan-view.domain';
import { PLAN_VIEW_SPAN_CHOICES } from '../plan-view.messages';
import { PlanViewLine } from './PlanViewLine.component';
import { PlanViewListItem } from './PlanViewListItem.component';

export function PlanView({ moment }: PlanViewProps) {
  const styles = useStyles();
  const [place, setPlace] = useState<PlanViewPlace>({ span: 'day', move: 0 });
  const { span } = place;
  const page = usePlanViewPage(moment, place);
  const { title, move, days, readUntilText } = page;
  const items = toPlanViewItems(page, span);

  return (
    <>
      <PlanViewLine page={page} span={span} onMove={by => setPlace({ span, move: move + by })} />
      <View style={styles.spans}>
        <SegmentField
          label="Show by"
          choices={PLAN_VIEW_SPAN_CHOICES}
          chosenValue={span}
          onChoose={chosen => setPlace({ span: chosen, move: 0 })}
        />
      </View>
      <PageList
        label={title}
        itemHeight={toPlanViewItemHeight}
        data={items}
        isSticky={isDayItem}
        header={
          items.length === 0 && <PageMessage kind="empty" message={days[0]?.emptyText ?? ''} />
        }
        footer={
          readUntilText !== null && (
            <ThemedText variant="muted" style={styles.readUntil}>
              {readUntilText}
            </ThemedText>
          )
        }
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

const useStyles = themedStyles(colors => ({
  spans: {
    justifyContent: 'center',
    height: 44,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  readUntil: { paddingVertical: 18, paddingHorizontal: cardPadding, fontSize: 14, lineHeight: 20 },
}));

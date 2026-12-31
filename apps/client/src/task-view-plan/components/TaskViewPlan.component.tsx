import { View } from 'react-native';

import { SegmentField } from '../../form/components/SegmentField.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { PageList } from '../../navigation/components/PageList.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { usePlanPage } from '../hooks/use-plan-page.hook';
import { toPlanItemHeight, toPlanItems } from '../plan-items.helpers';
import type { LoadedPlanProps } from '../task-view-plan.domain';
import { PLAN_SPAN_CHOICES } from '../task-view-plan.messages';
import { PlanArrows } from './PlanArrows.component';
import { PlanCalendar } from './PlanCalendar.component';
import { PlanListItem } from './PlanListItem.component';

export function TaskViewPlan({
  read,
  place,
  moment,
  onChooseSpan,
  onMove,
  onChooseCell,
}: LoadedPlanProps) {
  const styles = useStyles();
  const page = usePlanPage({ read, place, moment });
  const { title, canMoveBack, content } = page;
  const { span } = content;
  useScreenTitle(title);
  useScreenTitleNote({ text: `Tasks › ${read.view.name}`, place: 'above' });

  return (
    <>
      <BackButton
        fallback="/tasks"
        end={<PlanArrows span={span} canMoveBack={canMoveBack} onMove={onMove} />}
      />
      <View style={styles.spans}>
        <SegmentField
          label="Plan by"
          choices={PLAN_SPAN_CHOICES}
          chosenValue={span}
          onChoose={onChooseSpan}
        />
      </View>
      <PageList
        label="Planned tasks"
        itemHeight={toPlanItemHeight}
        data={toPlanItems(page)}
        header={
          content.span !== 'week' && (
            <PlanCalendar
              label={title}
              weekdays={content.span === 'month' ? content.weekdays : []}
              cells={content.cells}
              cellsPerRow={content.span === 'month' ? 7 : 3}
              onChooseCell={onChooseCell}
            />
          )
        }
        scrollResetKey={title}
        keyExtractor={item => item.key}
        renderItem={item => <PlanListItem item={item} />}
      />
    </>
  );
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
}));

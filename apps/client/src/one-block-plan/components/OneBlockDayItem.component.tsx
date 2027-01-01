import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import { PlanDayFrame } from '../../task-view-plan/components/PlanDayFrame.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { startLineHeight, toDayRowHeight, toOneBlockDayHeight } from '../one-block-items.helpers';
import type { OneBlockDayItemProps } from '../one-block-plan.domain';
import { PlannedRowLink } from './PlannedRowLink.component';
import { StartLine } from './StartLine.component';

export function OneBlockDayItem({ day }: OneBlockDayItemProps) {
  const { emptyText, starts } = day;

  return (
    <PlanDayFrame day={day} timeText={null} height={toOneBlockDayHeight(day)}>
      {starts.length === 0 && (
        <View style={[styles.start, styles.noStart]}>
          <ThemedText variant="muted">{emptyText}</ThemedText>
        </View>
      )}
      {starts.map(start => (
        <Fragment key={start.key}>
          <StartLine start={start} style={styles.start} timeStyle={styles.startTime} />
          {start.rows.map(row => (
            <PlannedRowLink
              key={row.key}
              row={row}
              style={[styles.row, { height: toDayRowHeight(row) }]}
              titleStyle={styles.title}
            />
          ))}
        </Fragment>
      ))}
    </PlanDayFrame>
  );
}

const sidePadding = { paddingLeft: 8, paddingRight: 15 };

const styles = StyleSheet.create({
  start: { height: startLineHeight, ...sidePadding },
  noStart: { justifyContent: 'center' },
  startTime: { fontSize: 13.5, lineHeight: 18 },
  row: sidePadding,
  title: { lineHeight: 18 },
});

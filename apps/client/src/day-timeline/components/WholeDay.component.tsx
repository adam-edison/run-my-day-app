import { ScrollView, StyleSheet } from 'react-native';

import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { WholeDayProps } from '../day-timeline.domain';
import { AlsoToday } from './AlsoToday.component';
import { DayArrows } from './DayArrows.component';
import { DayLoadMessage } from './DayLoadMessage.component';
import { WholeDayRow } from './WholeDayRow.component';

export function WholeDay({ page, isToday, onMove, onRetry }: WholeDayProps) {
  const { title, emptyText, rows, readState } = page;
  const alsoToday = isToday && <AlsoToday />;
  useScreenTitle(title);
  useScreenTitleNote({ text: 'Home', place: 'above' });

  return (
    <>
      <BackButton end={<DayArrows onMove={onMove} />} />
      {readState !== 'ready' && (
        <DayLoadMessage hasFailed={readState === 'failed'} onRetry={onRetry} />
      )}
      {readState === 'ready' && rows.length === 0 && (
        <ScrollView contentContainerStyle={styles.emptyDay}>
          <PageMessage kind="empty" message={emptyText} />
          {alsoToday}
        </ScrollView>
      )}
      {readState === 'ready' && rows.length > 0 && (
        <PageList
          label={title}
          itemHeight={rowMinHeight}
          data={rows}
          scrollResetKey={title}
          keyExtractor={row => row.id}
          footer={alsoToday}
          renderItem={(row, index) => <WholeDayRow row={row} index={index} />}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({ emptyDay: { flexGrow: 1 } });

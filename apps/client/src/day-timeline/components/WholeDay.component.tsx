import { PageMessage } from '../../layout/components/PageMessage.component';
import { useScreenTitle } from '../../layout/hooks/use-screen-title.hook';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { BackButton } from '../../navigation/components/BackButton.component';
import { PageList } from '../../navigation/components/PageList.component';
import { rowMinHeight } from '../../theme/theme.domain';
import type { WholeDayProps } from '../day-timeline.domain';
import { DayArrows } from './DayArrows.component';
import { WholeDayRow } from './WholeDayRow.component';

export function WholeDay({ page, onMove }: WholeDayProps) {
  const { title, emptyText, rows, hasPreviousDay, hasNextDay } = page;
  useScreenTitle(title);
  useScreenTitleNote({ text: 'Home', place: 'above' });

  return (
    <>
      <BackButton
        end={<DayArrows hasPreviousDay={hasPreviousDay} hasNextDay={hasNextDay} onMove={onMove} />}
      />
      {rows.length === 0 ? (
        <PageMessage kind="empty" message={emptyText} />
      ) : (
        <PageList
          label={title}
          itemHeight={rowMinHeight}
          data={rows}
          scrollResetKey={title}
          keyExtractor={row => row.id}
          renderItem={(row, index) => <WholeDayRow row={row} index={index} />}
        />
      )}
    </>
  );
}

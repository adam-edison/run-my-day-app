import { RowNote } from '../../layout/components/RowNote.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { type CustomRepeatPageProps, specificDatesHint } from '../repeat.domain';
import { DueCalendar } from './DueCalendar.component';

export function RepeatSpecificDates({ draft, calendar, canEdit }: CustomRepeatPageProps) {
  return (
    <>
      <RowNote>
        <ThemedText variant="muted">{specificDatesHint}</ThemedText>
      </RowNote>
      <DueCalendar
        {...calendar}
        draft=""
        chosenDates={draft.dates}
        shadedDates={[]}
        canEdit={canEdit}
        isInPage
      />
    </>
  );
}

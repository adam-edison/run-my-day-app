import CalendarDays from 'lucide-react-native/icons/calendar-days';
import X from 'lucide-react-native/icons/x';
import { useId } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { DetailRow } from '../../layout/components/DetailRow.component';
import { cardPadding } from '../../layout/layout.domain';
import { type DueRowProps, overduePillPadding } from '../due.domain';
import { DetailIcon } from './DetailIcon.component';
import { OverduePill } from './OverduePill.component';

export function DueRow({
  openProps,
  dueText,
  isOptional,
  isOverdue,
  isCompleted,
  isSlidingIn,
  errorMessage,
  onClear,
}: DueRowProps) {
  const errorId = useId();
  const isEmpty = dueText === '';
  const pill = (
    <View style={styles.pill}>
      <OverduePill text={dueText} isLarge />
    </View>
  );
  const clearButton = (
    <Pressable role="button" aria-label="Clear the due date" style={styles.clear} onPress={onClear}>
      <DetailIcon icon={X} />
    </Pressable>
  );

  return (
    <>
      <DetailRow
        {...openProps}
        label="Due"
        errorId={errorMessage === null ? undefined : errorId}
        value={isEmpty ? 'No due date' : dueText}
        spokenValue={isOverdue ? `${dueText}, overdue` : undefined}
        note={isOptional && !isEmpty ? 'optional' : undefined}
        icon={<DetailIcon icon={CalendarDays} />}
        badge={isOverdue ? pill : undefined}
        trailing={isEmpty || !openProps.canPress ? undefined : clearButton}
        isEmpty={isEmpty}
        isCrossedOut={isCompleted}
        isSlidingIn={isSlidingIn}
      />
      {errorMessage !== null && (
        <View style={styles.error}>
          <FormErrorMessage message={errorMessage} nativeID={errorId} />
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  pill: { flexShrink: 1, marginLeft: -overduePillPadding },
  clear: { alignItems: 'center', justifyContent: 'center', width: 40, height: 40 },
  error: { paddingHorizontal: cardPadding, paddingVertical: 9 },
});

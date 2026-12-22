import CalendarDays from 'lucide-react-native/icons/calendar-days';
import X from 'lucide-react-native/icons/x';
import { useId } from 'react';
import { StyleSheet, View } from 'react-native';

import { FormErrorMessage } from '../../form/components/FormErrorMessage.component';
import { IconButton } from '../../form/components/IconButton.component';
import { DetailRow } from '../../layout/components/DetailRow.component';
import { spacing } from '../../theme/theme.domain';
import { type DueRowProps, overduePillPadding } from '../due.domain';
import { DetailIcon } from './DetailIcon.component';
import { OverduePill } from './OverduePill.component';

export function DueRow({
  openProps,
  dueText,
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
    <IconButton
      label="Clear the due date"
      icon={X}
      disabled={!openProps.canPress}
      onPress={onClear}
    />
  );

  return (
    <>
      <DetailRow
        {...openProps}
        label="Due"
        errorId={errorMessage === null ? undefined : errorId}
        value={isEmpty ? 'No due date' : dueText}
        spokenValue={isOverdue ? `${dueText}, overdue` : undefined}
        icon={<DetailIcon icon={CalendarDays} />}
        badge={isOverdue ? pill : undefined}
        trailing={isEmpty ? undefined : clearButton}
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
  pill: { marginLeft: -overduePillPadding },
  error: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
});

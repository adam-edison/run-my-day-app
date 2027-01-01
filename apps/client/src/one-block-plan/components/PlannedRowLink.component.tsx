import { cardPadding } from '../../layout/layout.domain';
import { RowLink } from '../../navigation/components/RowLink.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { PlannedRowLinkProps } from '../one-block-plan.domain';
import { toRowTimeText } from '../one-block-plan.messages';

export function PlannedRowLink({ row }: PlannedRowLinkProps) {
  const styles = useStyles();
  const { title, routineId, taskId, doesFit } = row;
  const id = routineId ?? taskId;
  const timeText = toRowTimeText(row);

  return (
    <RowLink
      pathname={routineId === null ? '/tasks/[id]' : '/routines/[id]'}
      id={id ?? ''}
      label={`${title}, ${timeText}`}
      isDisabled={id === null}
      style={styles.link}
    >
      <ThemedText numberOfLines={2} style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText variant="muted" numberOfLines={1} style={!doesFit && styles.noFit}>
        {timeText}
      </ThemedText>
    </RowLink>
  );
}

const useStyles = themedStyles(colors => ({
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: cardPadding,
  },
  title: { flex: 1, minWidth: 0, lineHeight: 18 },
  noFit: { color: colors.destructive },
}));

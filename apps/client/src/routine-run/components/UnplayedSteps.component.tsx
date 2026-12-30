import { View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, rowMinHeight } from '../../theme/theme.domain';
import type { UnplayedStepsProps } from '../unplayed-steps.domain';

const TITLE = 'Did not play';

export function UnplayedSteps({ steps }: UnplayedStepsProps) {
  const styles = useStyles();

  if (steps.length === 0) {
    return null;
  }

  return (
    <>
      <PageListHeader label={TITLE} />
      <View role="list" aria-label={TITLE}>
        {steps.map(({ stepId, stepTitle }, index) => (
          <View
            key={stepId}
            role="listitem"
            style={[styles.row, index % 2 === 1 && styles.stripedRow]}
          >
            <ThemedText style={styles.title}>{stepTitle}</ThemedText>
            <ThemedText variant="muted" style={styles.reason}>
              Too long for the limit
            </ThemedText>
          </View>
        ))}
      </View>
    </>
  );
}

const useStyles = themedStyles(colors => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: rowMinHeight,
    paddingVertical: 5,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  stripedRow: { backgroundColor: colors.stripe },
  title: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  reason: { flexShrink: 0, fontSize: 13.5, lineHeight: 18 },
}));

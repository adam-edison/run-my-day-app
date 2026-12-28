import { toFoundLabels } from '@run-my-day/core/label';
import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import { useLabelFolds } from '../hooks/use-label-folds.hook';
import type { LabelSectionProps } from '../label-row.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { LabelFoldAll } from './LabelFoldAll.component';
import { LabelList } from './LabelList.component';

export function LabelSection(props: LabelSectionProps) {
  const styles = useStyles();
  const { kind, list, search } = props;
  const { labels } = list;
  const folds = useLabelFolds(labels);
  const { one, many, title } = LABEL_KIND_TEXTS[kind];
  const isFound = toFoundLabels({ labels, kind, search }).length > 0;
  const isSearching = search.trim() !== '';

  return (
    <View role="group" aria-label={title}>
      <View style={styles.heading}>
        <ThemedText style={styles.title}>{title}</ThemedText>
        {kind === 'tag' && !isSearching && <LabelFoldAll folds={folds} />}
      </View>
      {isFound ? (
        <LabelList {...props} look="drawer" folds={folds} />
      ) : (
        <ThemedText variant="muted" style={styles.message}>
          {isSearching ? `No ${one} matches.` : `No ${many} yet.`}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(colors => ({
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 42,
    paddingLeft: 15,
  },
  title: {
    color: colors.mutedForeground,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
  },
  message: { paddingHorizontal: 15, paddingVertical: 8 },
}));

import { toChosenLabels } from '@run-my-day/core/label';
import X from 'lucide-react-native/icons/x';
import { Pressable, View } from 'react-native';

import { LabelName } from '../../label/components/LabelName.component';
import { LABEL_KIND_TEXTS } from '../../label/label.messages';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { FilterLabelValueProps } from '../task-view.domain';

export function FilterLabelValue({ condition, list, onChange }: FilterLabelValueProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const kind = condition.property === 'category' ? 'category' : 'tag';
  const chosenIds = Array.isArray(condition.value) ? condition.value : [];
  const chosen = toChosenLabels(list.labels, chosenIds);

  if (chosen.length === 0) {
    return null;
  }

  return (
    <View role="list" aria-label={`Chosen ${LABEL_KIND_TEXTS[kind].many}`}>
      {chosen.map(label => (
        <View key={label.id} role="listitem">
          <Pressable
            role="button"
            aria-label={`Remove ${label.name}`}
            style={styles.name}
            onPress={() =>
              onChange({ type: 'value', value: chosenIds.filter(id => id !== label.id) })
            }
          >
            <LabelName label={label} />
            <X size={13} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.sm,
    maxWidth: '100%',
    minHeight: 34,
  },
}));

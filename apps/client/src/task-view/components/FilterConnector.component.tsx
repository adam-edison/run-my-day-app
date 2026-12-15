import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { FilterConnectorProps } from '../task-view.domain';
import { FILTER_MATCH_CHOICES } from '../task-view.messages';
import { ChoiceMenuButton } from './ChoiceMenuButton.component';

export function FilterConnector({ index, group, groupIndex, onEdit }: FilterConnectorProps) {
  const styles = useStyles();
  const matchLabel = group.match === 'all' ? 'And' : 'Or';

  if (index === 1) {
    return (
      <View style={styles.cell}>
        <ChoiceMenuButton
          label="And or Or"
          value={group.match}
          choices={FILTER_MATCH_CHOICES}
          onChoose={match => onEdit({ type: 'matchChanged', groupIndex, match })}
        />
      </View>
    );
  }

  return (
    <View style={styles.cell}>
      <ThemedText variant="muted">{index === 0 ? 'Where' : matchLabel}</ThemedText>
    </View>
  );
}

const useStyles = themedStyles(() => ({
  cell: { width: 76, alignItems: 'flex-start' },
}));

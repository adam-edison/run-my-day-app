import { View } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontSize } from '../../theme/theme.domain';
import type { HomeTitleProps } from '../navigation.domain';

export function HomeTitle({ title, titleNote }: HomeTitleProps) {
  const styles = useStyles();

  return (
    <View style={styles.titles}>
      <ThemedText role="heading" aria-level={1} variant="sectionTitle" style={styles.title}>
        {title}
      </ThemedText>
      {titleNote !== null && (
        <ThemedText variant="muted" numberOfLines={1} style={styles.note}>
          {titleNote.text}
        </ThemedText>
      )}
    </View>
  );
}

const useStyles = themedStyles(() => ({
  titles: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { paddingLeft: 12, fontSize: 19 },
  note: { flex: 1, minWidth: 0, fontSize: fontSize.label },
}));

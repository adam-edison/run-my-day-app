import { StyleSheet, View } from 'react-native';

import type { TagNamesProps } from '../label.domain';
import { LabelName } from './LabelName.component';

export function TagNames({ tags, size, isStrong }: TagNamesProps) {
  return (
    <View style={styles.tags}>
      {tags.map(tag => (
        <LabelName key={tag.id} label={tag} size={size} isStrong={isStrong} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tags: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 },
});

import type { PropsWithChildren } from 'react';
import { StyleSheet } from 'react-native';

import { radius } from '../../theme/theme.domain';
import { Card } from './Card.component';

export function EditorSection({ children }: PropsWithChildren) {
  return <Card style={styles.section}>{children}</Card>;
}

const styles = StyleSheet.create({
  section: { padding: 14, borderRadius: radius.base, boxShadow: 'none' },
});

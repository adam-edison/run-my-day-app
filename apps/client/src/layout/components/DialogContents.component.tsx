import { ScrollView, StyleSheet } from 'react-native';

import type { DialogContentsProps } from '../layout.domain';

export function DialogContents({ footer, children }: DialogContentsProps) {
  if (footer === undefined) {
    return children;
  }

  return (
    <>
      <ScrollView style={styles.middle}>{children}</ScrollView>
      {footer}
    </>
  );
}

const styles = StyleSheet.create({
  middle: { flexShrink: 1 },
});

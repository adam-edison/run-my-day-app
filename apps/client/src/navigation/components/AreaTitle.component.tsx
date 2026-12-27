import { StyleSheet } from 'react-native';

import { hiddenHeading } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import type { AreaTitleProps } from '../navigation.domain';
import { AreaTabs } from './AreaTabs.component';
import { HomeTitle } from './HomeTitle.component';

export function AreaTitle({ area, page, title, titleNote }: AreaTitleProps) {
  if (page.path === '/') {
    return <HomeTitle title={title} titleNote={titleNote} />;
  }

  return (
    <>
      <ThemedText role="heading" aria-level={1} style={styles.hiddenHeading}>
        {title}
      </ThemedText>
      <AreaTabs area={area} currentPage={page} />
    </>
  );
}

const styles = StyleSheet.create({ hiddenHeading });

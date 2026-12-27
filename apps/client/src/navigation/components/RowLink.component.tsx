import { Link } from 'expo-router';
import { useContext } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import type { RowLinkProps } from '../navigation.domain';
import { TrailContext } from '../trail.context';
import { toHoldProps } from '../row-hold.helpers';
import { toTrailParams } from '../trail';

export function RowLink({
  pathname,
  id,
  label,
  isDisabled,
  style,
  onHold,
  children,
}: RowLinkProps) {
  const trail = useContext(TrailContext);
  const trailParams = toTrailParams(trail);
  const linkStyle = StyleSheet.flatten([style, onHold !== undefined && styles.holdable]);

  if (isDisabled) {
    return (
      <View aria-label={label} style={style}>
        {children}
      </View>
    );
  }

  return (
    <Link href={{ pathname, params: { id, ...trailParams } }} asChild>
      <Pressable aria-label={label} {...toHoldProps(onHold)} style={linkStyle}>
        {children}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  holdable: { userSelect: 'none', WebkitTouchCallout: 'none' } as ViewStyle,
});

import { StyleSheet, View } from 'react-native';

import { useColorSchemeName } from '../../theme/hooks/use-color-scheme-name.hook';
import { screenBackgroundGlows } from '../../theme/screen-background-glows.domain';

export function ScreenBackgroundGlow() {
  const colorSchemeName = useColorSchemeName();

  return (
    <View pointerEvents="none" style={styles.frame} testID="screen-background-glow">
      {screenBackgroundGlows[colorSchemeName].map((glow, index) => (
        <View
          key={index}
          testID={`screen-background-glow-${colorSchemeName}-${index}`}
          style={[
            styles.glow,
            {
              top: glow.top,
              right: glow.right,
              bottom: glow.bottom,
              left: glow.left,
              width: glow.width,
              height: glow.height,
              backgroundImage: `radial-gradient(closest-side, ${glow.color}, ${glow.transparentColor})`,
              filter: `blur(${glow.blur}px)`,
            } as never,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  glow: {
    position: 'absolute',
    borderRadius: 9999,
  },
});

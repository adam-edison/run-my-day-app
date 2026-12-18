import type { ColorSchemeName } from '@run-my-day/core/theme';

export interface ScreenBackgroundGlow {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  width: number;
  height: number;
  blur: number;
  color: string;
  transparentColor: string;
}

export const screenBackgroundGlows: Record<ColorSchemeName, ScreenBackgroundGlow[]> = {
  light: [
    {
      top: -200,
      right: -220,
      width: 560,
      height: 460,
      blur: 34,
      color: 'rgba(245, 196, 106, 0.7)',
      transparentColor: 'rgba(245, 196, 106, 0)',
    },
    {
      top: 300,
      left: -260,
      width: 480,
      height: 480,
      blur: 40,
      color: 'rgba(247, 221, 160, 0.48999999999999994)',
      transparentColor: 'rgba(247, 221, 160, 0)',
    },
    {
      bottom: -180,
      right: -120,
      width: 520,
      height: 360,
      blur: 36,
      color: 'rgba(242, 181, 145, 0.5599999999999999)',
      transparentColor: 'rgba(242, 181, 145, 0)',
    },
  ],
  dark: [
    {
      bottom: -200,
      right: -220,
      width: 560,
      height: 460,
      blur: 34,
      color: 'rgba(240, 240, 236, 0.26)',
      transparentColor: 'rgba(240, 240, 236, 0)',
    },
    {
      bottom: 300,
      left: -260,
      width: 480,
      height: 480,
      blur: 40,
      color: 'rgba(226, 226, 222, 0.15)',
      transparentColor: 'rgba(226, 226, 222, 0)',
    },
    {
      top: -180,
      right: -120,
      width: 520,
      height: 360,
      blur: 36,
      color: 'rgba(210, 212, 218, 0.15)',
      transparentColor: 'rgba(210, 212, 218, 0)',
    },
  ],
};

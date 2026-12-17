import { Platform } from 'react-native';

export const monoFontFamily = Platform.select({ ios: 'Menlo', default: 'monospace' });

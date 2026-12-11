import { createSelectorRule } from './selector-rule';

const colorValuePattern =
  '/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\\b|\\b(rgba?|hsla?|oklch)\\(/i';

const noColorValues = createSelectorRule('Disallows color values outside the theme folder', [
  {
    selector:
      `Literal[value=${colorValuePattern}], ` + `TemplateElement[value.raw=${colorValuePattern}]`,
    message: 'Move the color value into the theme folder of the app: apps/client/src/theme.',
  },
]);

export default noColorValues;

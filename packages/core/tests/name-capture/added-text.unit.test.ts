import { describe, expect, it } from 'vitest';

import { withoutAddedText } from '../../src/name-capture/name-capture';

describe('the text of an add field after an item was added', () => {
  it('is empty when nothing else was typed', () => {
    expect(withoutAddedText('Shower', 'Shower')).toBe('');
  });

  it('keeps the text that was typed while the item was being saved', () => {
    expect(withoutAddedText('ShowerPack gym bag', 'Shower')).toBe('Pack gym bag');
  });

  it('keeps the whole text when it no longer starts with the added text', () => {
    expect(withoutAddedText('Vitamins', 'Shower')).toBe('Vitamins');
  });
});

import { colors, palette, radius, sizes, spacing, textStyles } from './index';

/** Guards the tokens against accidental edits: values must match the design-system image. */
describe('theme', () => {
  const hex = /^#[0-9A-F]{6}$/;

  it('every primitive is a 6-digit upper-case hex colour', () => {
    for (const value of Object.values(palette)) expect(value).toMatch(hex);
  });

  it('every semantic colour points at a primitive', () => {
    const primitives = new Set<string>(Object.values(palette));
    for (const group of ['brand', 'bg', 'text', 'border', 'icon'] as const) {
      for (const value of Object.values(colors[group])) expect(primitives.has(value)).toBe(true);
    }
  });

  it('matches the design-system key colours', () => {
    expect(colors.brand.primary).toBe('#0A1A4F');
    expect(colors.brand.accent).toBe('#FDB022');
    expect(colors.bg.page).toBe('#FBFCFE');
    expect(colors.text.link).toBe('#1877F2');
    expect(colors.text.required).toBe('#E11D48');
  });

  it('spacing and radius scales match the design system', () => {
    expect(Object.values(spacing)).toEqual([4, 8, 12, 16, 20, 26, 32]);
    expect(radius).toEqual({ sm: 6, md: 7.5, lg: 12, xl: 28, full: 999 });
  });

  it('component sizes match the design system', () => {
    expect(sizes.button).toBe(44);
    expect(sizes.buttonLarge).toBe(48);
    expect(sizes.input).toBe(40);
    expect(sizes.filterChip).toBe(36);
    expect(sizes.bottomNav).toBe(80);
    expect([sizes.toggleWidth, sizes.toggleHeight]).toEqual([40, 22]);
    expect(sizes.thumbnail).toBe(108);
  });

  it('uses Inter for every text style', () => {
    for (const style of Object.values(textStyles)) expect(style.fontFamily).toMatch(/^Inter_/);
    expect(textStyles.h1.fontSize).toBe(24);
    expect(textStyles.button.fontSize).toBe(13.5);
  });
});

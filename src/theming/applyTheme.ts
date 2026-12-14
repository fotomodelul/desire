import type { Theme } from './Theme';

/**
 * Applies a theme's colors and typography as CSS variables on the document
 * root. Colors are stripped of their hsl() wrapper because the stylesheet
 * composes them as `hsl(var(--token))`.
 */
export function applyTheme(theme: Theme): void {
  const root = document.documentElement;

  Object.entries(theme.colors).forEach(([key, value]) => {
    if (typeof value === 'string' && value.startsWith('hsl(')) {
      root.style.setProperty(`--${key}`, value.replace('hsl(', '').replace(')', ''));
    }
  });

  Object.entries(theme.typography).forEach(([typographyItem, values]) => {
    if (!values) return;
    Object.entries(values).forEach(([key, value]) => {
      if (value !== undefined) {
        root.style.setProperty(`--${typographyItem}-${key}`, value);
      }
    });
  });
}

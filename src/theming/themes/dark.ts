import type { Theme } from '../Theme';

const darkTheme: Theme = {
  name: 'dark',
  colors: {
    background: 'hsl(232 27% 8%)',
    foreground: 'hsl(248 37% 96%)',
    card: 'hsl(233 26% 13%)',
    cardForeground: 'hsl(248 37% 96%)',
    popover: 'hsl(233 26% 13%)',
    popoverForeground: 'hsl(248 37% 96%)',
    primary: 'hsl(258 93% 72%)',
    primaryForeground: 'hsl(247 42% 12%)',
    secondary: 'hsl(235 26% 17%)',
    secondaryForeground: 'hsl(248 37% 96%)',
    tertiary: 'hsl(214 100% 57.1%)',
    tertiaryForeground: 'hsl(0 0% 98%)',
    muted: 'hsl(235 26% 17%)',
    mutedForeground: 'hsl(242 21% 73%)',
    accent: 'hsl(251 32% 21%)',
    accentForeground: 'hsl(263 92% 81%)',
    success: 'hsl(152 68% 62%)',
    successForeground: 'hsl(0 0% 98%)',
    warning: 'hsl(40 91% 69%)',
    warningForeground: 'hsl(0 0% 98%)',
    destructive: 'hsl(0 72% 51%)',
    destructiveForeground: 'hsl(0 0% 98%)',
    border: 'hsl(239 22% 23%)',
    notification: 'hsl(239 22% 23%)',
    input: 'hsl(239 22% 23%)',
    ring: 'hsl(263 92% 81%)',
    overlay: 'hsl(0 0% 100%)',
  },
  typography: {
    h1: {
      fontSize: '32px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '700',
    },
    h2: {
      fontSize: '24px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '700',
    },
    h3: {
      fontSize: '20px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '600',
    },
    h4: {
      fontSize: '18px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '600',
    },
    h5: {
      fontSize: '16px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '500',
    },
    h6: {
      fontSize: '14px',
      fontFamily: 'Bricolage Grotesque',
      fontWeight: '500',
    },
    body: {
      fontSize: '14px',
      fontFamily: 'Inter',
      fontWeight: '400',
    },
    caption: {
      fontSize: '12px',
      fontFamily: 'Inter',
      fontWeight: '300',
    },
    button: {
      fontSize: '16px',
      fontFamily: 'Inter',
      fontWeight: '500',
    },
  },
};

export default darkTheme;

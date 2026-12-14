import type { Theme } from '../Theme';

const lightTheme: Theme = {
  name: 'light',
  colors: {
    background: 'hsl(255 62% 98%)',
    foreground: 'hsl(249 36% 17%)',
    card: 'hsl(0 0% 100%)',
    cardForeground: 'hsl(249 36% 17%)',
    popover: 'hsl(0 0% 100%)',
    popoverForeground: 'hsl(249 36% 17%)',
    primary: 'hsl(256 66% 43%)',
    primaryForeground: 'hsl(0 0% 100%)',
    secondary: 'hsl(254 52% 94%)',
    secondaryForeground: 'hsl(249 36% 17%)',
    tertiary: 'hsl(214 100% 57.1%)',
    tertiaryForeground: 'hsl(0 0% 98%)',
    muted: 'hsl(255 42% 93%)',
    mutedForeground: 'hsl(247 20% 38%)',
    accent: 'hsl(254 64% 93%)',
    accentForeground: 'hsl(258 63% 40%)',
    success: 'hsl(152 74% 28%)',
    successForeground: 'hsl(0 0% 98%)',
    warning: 'hsl(31 92% 30%)',
    warningForeground: 'hsl(0 0% 98%)',
    destructive: 'hsl(0 84.2% 60.2%)',
    destructiveForeground: 'hsl(0 0% 98%)',
    border: 'hsl(254 27% 84%)',
    notification: 'hsl(254 27% 84%)',
    input: 'hsl(254 27% 84%)',
    ring: 'hsl(258 63% 40%)',
    overlay: 'hsl(0 0% 0%)',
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

export default lightTheme;

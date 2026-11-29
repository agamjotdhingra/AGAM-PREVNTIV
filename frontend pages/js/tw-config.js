/**
 * Prevntiv — shared design tokens for every role area (Tailwind CDN config).
 * Load right after https://cdn.tailwindcss.com. One palette per design family from Figma:
 *   pa  — welcome + professional access (green #006C49)
 *   ob  — patient onboarding (same family, onboarding naming)
 *   brand / canvas — admin-style portals: doctor, hospital, lab, platform admin (#029C6B)
 * The founder's patient app (/patient) keeps its own config and is not affected.
 */
window.tailwind = window.tailwind || {};
tailwind.config = {
  theme: {
    extend: {
      colors: {
        pa: {
          primary: '#006C49', container: '#00855A', surface: '#F4FBF4', mint: '#E6F4EC',
          outline: '#C3CAC3', line: '#DDE4DD', ink: '#191C1A', muted: '#404943', subtle: '#6F7970',
        },
        ob: {
          primary: '#006C49',
          'primary-hover': '#00563A',
          container: '#00855A',
          surface: '#F4FBF4',
          bright: '#FBFDFA',
          outline: '#C3CAC3',
          line: '#DDE4DD',
          ink: '#191C1A',
          muted: '#404943',
          subtle: '#6F7970',
          healthy: '#B7EDC9',
          'on-healthy': '#00522F',
        },
        brand: { DEFAULT: '#029C6B', dark: '#017A53', light: '#EDFAF5', mint: '#E8F8F2' },
        canvas: '#F8FAFC',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'] },
      maxWidth: { admin: '1280px' },
    },
  },
};

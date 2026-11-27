import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-outfit)', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        brand: {
          blue: 'var(--brand-blue)',
          yellow: 'var(--brand-yellow)',
          red: 'var(--brand-red)',
          'red-dark': 'var(--brand-red-dark)',
          'red-hover': 'var(--brand-red-hover)',
          sidebar: 'var(--brand-sidebar)',
          'sidebar-hover': 'var(--brand-sidebar-hover)',
          canvas: 'var(--brand-canvas)',
          surface: 'var(--brand-surface)',
          border: 'var(--brand-border)',
          muted: 'var(--brand-muted)',
          heading: 'var(--brand-heading)',
        },
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        'card-md': 'var(--shadow-card-md)',
      },
      borderRadius: {
        card: '12px',
      },
    },
  },
  plugins: [],
};

export default config;

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  darkMode: 'class',
  theme: {
    borderRadius: {
      none: '0px',
      sm: '6px',
      DEFAULT: '6px',
      md: '6px',
      lg: '10px',
      full: '999px',
    },
    boxShadow: {
      none: 'none',
      overlay: 'var(--shadow-overlay)',
    },
    fontSize: {
      hero: ['30px', { lineHeight: '36px', fontWeight: '600', letterSpacing: '-0.02em' }],
      title: ['20px', { lineHeight: '28px', fontWeight: '600', letterSpacing: '-0.01em' }],
      body: ['14px', { lineHeight: '20px', fontWeight: '500' }],
      sub: ['13px', { lineHeight: '18px', fontWeight: '400' }],
      label: ['12px', { lineHeight: '16px', fontWeight: '500' }],
      micro: ['11px', { lineHeight: '16px', fontWeight: '500', letterSpacing: '0.06em' }],
    },
    extend: {
      colors: {
        page: 'var(--bg-page)',
        surface: 'var(--bg-surface)',
        sunken: 'var(--bg-sunken)',
        hairline: 'var(--border-hairline)',
        inputBorder: 'var(--border-input)',
        ink: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
        },
        brand: {
          DEFAULT: 'var(--brand)',
          hover: 'var(--brand-hover)',
          btn: 'var(--brand-btn)',
          btnHover: 'var(--brand-btn-hover)',
          tint: 'var(--brand-tint)',
        },
        dataAccent: 'var(--data-accent)',
        success: {
          DEFAULT: 'var(--success)',
          tint: 'var(--success-tint)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          text: 'var(--warning-text)',
          tint: 'var(--warning-tint)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          hover: 'var(--danger-hover)',
          tint: 'var(--danger-tint)',
        },
      },
      spacing: {
        11: '44px',
        14: '56px',
        16: '64px',
      },
    },
  },
  plugins: [],
};

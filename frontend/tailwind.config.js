const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { bg: v('bg'), surface: v('surface'), ink: v('ink'), muted: v('muted'), line: v('line'),
        brand: v('brand'), violet: v('violet'), coral: v('coral'), sun: v('sun'), ok: v('ok'), bad: v('bad') },
      fontFamily: { sans: ['"DM Sans"', 'system-ui', 'sans-serif'], display: ['"Bricolage Grotesque"', '"DM Sans"', 'sans-serif'] },
      boxShadow: { soft: '0 1px 2px rgb(0 0 0 / .04), 0 8px 24px -12px rgb(15 23 42 / .18)' },
    },
  },
  plugins: [],
};

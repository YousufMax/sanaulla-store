import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brandPink: '#e00078',
        brandMagenta: '#d4145a',
        brandDarkPink: '#b31265',
        sanaullaPink: '#e6007e',
        sanaullaPinkDark: '#c70a5c',
        brandGold: '#dca626',
        sanaullaGold: '#d4af37',
        offerGold: '#d99e0b',
        offerYellow: '#d99000',
        brandMaroon: '#520c15',
        brandCream: '#fbf4ea',
        brandCreamSoft: '#fdfbf7',
        brandPeach: '#faede0',
        brandSand: '#f6f2ec',
        darkSlate: '#1a1a1a',
        saleBlack: '#111827',
        waGreen: '#25D366',
        saveRed: '#d32f2f',
      },
      fontFamily: {
        sans: ['var(--font-montserrat)', 'Montserrat', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['var(--font-playfair)', 'Playfair Display', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;

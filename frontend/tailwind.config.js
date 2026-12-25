/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // IRA Official Dark Glassmorphism Palette
        'ira-bg': '#0B0D13',
        'ira-bg-2': '#11141D',
        'ira-elevated': '#171B27',
        'ira-surface': '#1D2230',
        'ira-hover': '#252B3B',
        'ira-mint': '#2FE0B0',
        'ira-mint-bright': '#42EAC0',
        'ira-teal': '#12BFA0',
        'ira-teal-deep': '#087C6B',
        'ira-mint-soft': '#B1F5E4',
        'ira-coral': '#F39A7D',
        'ira-peach': '#F6B69A',
        'ira-coral-soft': '#F7D0C0',
        'ira-text': '#F5F6FA',
        'ira-text-2': '#B0B7C5',
        'ira-muted': '#818A9B',
        'ira-disabled': '#60697A',
        // Legacy aliases mapped cleanly to IRA tokens
        darkbg: '#0B0D13',
        cards: '#171B27',
        borders: 'rgba(255,255,255,0.075)',
        'primary-green': '#2FE0B0',
        'hover-green': '#42EAC0',
        muted: '#818A9B',
        neon: '#2FE0B0',
        surface: '#1D2230',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'dot-pulse': {
          '0%, 100%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.25)', opacity: '0.75' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'dot-pulse': 'dot-pulse 2.2s ease-in-out infinite',
      },
    },
  },
  corePlugins: {
    preflight: false,
  },
  plugins: [],
};

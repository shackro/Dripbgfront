const brandAccent = {
  50: 'rgb(var(--accent-50) / <alpha-value>)',
  100: 'rgb(var(--accent-100) / <alpha-value>)',
  200: 'rgb(var(--accent-200) / <alpha-value>)',
  300: 'rgb(var(--accent-300) / <alpha-value>)',
  400: 'rgb(var(--accent-400) / <alpha-value>)',
  500: 'rgb(var(--accent-500) / <alpha-value>)',
  600: 'rgb(var(--accent-600) / <alpha-value>)',
  700: 'rgb(var(--accent-700) / <alpha-value>)',
  800: 'rgb(var(--accent-800) / <alpha-value>)',
  900: 'rgb(var(--accent-900) / <alpha-value>)',
  950: 'rgb(var(--accent-950) / <alpha-value>)',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: 'rgb(var(--brand-primary) / <alpha-value>)',
        secondary: 'rgb(var(--brand-secondary) / <alpha-value>)',
        dark: '#09090B',
        'dark-card': '#18181B',
        amber: brandAccent,
        pink: brandAccent,
        yellow: brandAccent,
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'flash': 'flash 0.5s ease-in-out',
      },
      keyframes: {
        flash: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.2)', backgroundColor: '#22c55e' },
        }
      }
    },
  },
  plugins: [],
};

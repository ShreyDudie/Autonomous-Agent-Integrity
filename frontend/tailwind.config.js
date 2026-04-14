/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cyberBg: '#050816',
        neonBlue: '#38bdf8',
        neonRed: '#f43f5e',
        neonGreen: '#22c55e',
        neonAmber: '#f59e0b',
      },
      fontFamily: {
        cyber: ['Chakra Petch', 'sans-serif'],
        terminal: ['IBM Plex Mono', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 18px rgba(56, 189, 248, 0.18)',
      },
      animation: {
        pulseGlow: 'pulseGlow 2.2s ease-in-out infinite',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 12px rgba(56, 189, 248, 0.2)' },
          '50%': { boxShadow: '0 0 22px rgba(244, 63, 94, 0.4)' },
        },
      },
    },
  },
  plugins: [],
}


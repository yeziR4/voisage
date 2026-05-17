/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        voi: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        emerald: {
          950: '#050805', // Deep dark green for main background
        },
        forest: {
          900: '#0d110d', // Card background
          800: '#1a231a', // Borders
        },
        lime: {
          accent: '#b8ff20', // Main neon accent
          glow: 'rgba(184, 255, 32, 0.4)',
        },
        surface: {
          50: '#050805',
          100: '#0d110d',
          200: '#161d16',
          300: '#1e281e',
          400: '#2a382a',
        },
        wad: {
          green: '#b8ff20',
          red: '#ff4d4d',
          yellow: '#f4c430',
          cyan: '#34d399',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-lime': 'glowLime 2s ease-in-out infinite alternate',
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.4s ease-out',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        glowLime: {
          '0%': { boxShadow: '0 0 5px rgba(184, 255, 32, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(184, 255, 32, 0.6), 0 0 40px rgba(184, 255, 32, 0.2)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
    },
  },
  plugins: [],
}

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Background layers
        'bg-primary': '#0a0a0f',
        'bg-secondary': '#12121a',
        'bg-tertiary': '#1a1a2e',

        // Borders
        'border-default': '#2a2a3a',
        'border-glow': 'rgba(0, 240, 255, 0.2)',

        // Text
        'text-primary': '#f0f0f0',
        'text-secondary': '#a0a0b0',
        'text-tertiary': '#6b7280',

        // Neon accents
        neon: {
          cyan: '#00f0ff',
          green: '#39ff14',
          amber: '#ff9f1c',
          red: '#ff3366',
          purple: '#a855f7',
        },

        // Muted / status accents
        'muted-green': '#2a9d4a',
        'grey-muted': '#6b7280',
      },

      fontFamily: {
        heading: ['var(--font-space-grotesk)', 'sans-serif'],
        body: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },

      fontSize: {
        'display': ['2rem', { lineHeight: '1.2', fontWeight: '700' }],    // 32px -- h1
        'heading': ['1.5rem', { lineHeight: '1.3', fontWeight: '600' }],  // 24px -- h2
        'subheading': ['1.25rem', { lineHeight: '1.4', fontWeight: '600' }], // 20px -- h3
        'body-lg': ['1.125rem', { lineHeight: '1.5', fontWeight: '400' }], // 18px
        'body': ['1rem', { lineHeight: '1.5', fontWeight: '400' }],        // 16px
        'body-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }], // 14px
        'caption': ['0.8125rem', { lineHeight: '1.4', fontWeight: '400' }], // 13px
        'data': ['0.875rem', { lineHeight: '1.4', fontWeight: '500' }],    // 14px mono
      },

      borderRadius: {
        'card': '12px',
        'button': '8px',
        'input': '8px',
        'tooltip': '8px',
        'pill': '9999px',
      },

      boxShadow: {
        'glow-cyan': '0 0 12px rgba(0, 240, 255, 0.3), 0 0 24px rgba(0, 240, 255, 0.1)',
        'glow-green': '0 0 12px rgba(57, 255, 20, 0.3), 0 0 24px rgba(57, 255, 20, 0.1)',
        'glow-amber': '0 0 12px rgba(255, 159, 28, 0.3), 0 0 24px rgba(255, 159, 28, 0.1)',
        'glow-red': '0 0 12px rgba(255, 51, 102, 0.3), 0 0 24px rgba(255, 51, 102, 0.1)',
        'glow-purple': '0 0 12px rgba(168, 85, 247, 0.3), 0 0 24px rgba(168, 85, 247, 0.1)',
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2)',
        'card-hover': '0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.3)',
      },


      backdropBlur: {
        'glass': '12px',
      },

      animation: {
        'neon-pulse': 'neon-pulse 2s ease-in-out infinite',
        'shimmer': 'shimmer 1.5s linear infinite',
        'fade-in': 'fade-in 200ms ease-out',
        'slide-in': 'slide-in 300ms ease-out',
        'scale-in': 'scale-in 200ms ease-out',
        'chart-grow': 'chart-grow 600ms ease-out',
      },

      keyframes: {
        'neon-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-in': {
          from: { opacity: '0', transform: 'translateY(-10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.95)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        'chart-grow': {
          from: { transform: 'scaleY(0)', transformOrigin: 'bottom' },
          to: { transform: 'scaleY(1)', transformOrigin: 'bottom' },
        },
      },

      transitionDuration: {
        '0': '0ms',
        '150': '150ms',
        '200': '200ms',
        '300': '300ms',
        '600': '600ms',
      },

      spacing: {
        '18': '4.5rem',
        '88': '22rem',
        '112': '28rem',
        '128': '32rem',
      },

      gridTemplateColumns: {
        'spaces-desktop': 'repeat(3, minmax(0, 1fr))',
        'spaces-tablet': 'repeat(2, minmax(0, 1fr))',
        'spaces-mobile': 'repeat(1, minmax(0, 1fr))',
        'admin-stats': 'repeat(5, minmax(0, 1fr))',
        'heatmap': 'repeat(16, minmax(0, 1fr))',
      },

      minHeight: {
        'screen-content': 'calc(100vh - 80px)',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms')({
      strategy: 'class', // Only apply form styles to elements with a class, avoiding global style conflicts
    }),
  ],
};

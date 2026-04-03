import type { Config } from 'tailwindcss'

const config: Config = {
  // Enable class-based dark mode (controlled by next-themes)
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/providers/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Semantic color tokens that flip with theme
        surface: {
          DEFAULT: 'rgb(var(--color-surface) / <alpha-value>)',
        },
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-in-from-top-1': {
          from: { transform: 'translateY(-4px)' },
          to: { transform: 'translateY(0)' },
        },
      },
      animation: {
        'in': 'fade-in 0.15s ease-out, slide-in-from-top-1 0.15s ease-out',
      },
    },
  },
  plugins: [],
}

export default config

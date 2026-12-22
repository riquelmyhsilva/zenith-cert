import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Tokens oficiais — canais RGB para suporte completo a /opacidade no Tailwind 3
        surface: {
          DEFAULT: 'rgb(var(--surface-rgb) / <alpha-value>)',
          subtle: 'rgb(var(--surface-subtle-rgb) / <alpha-value>)',
          // Alias legado mantido até a Etapa 8
          secondary: 'rgb(var(--surface-subtle-rgb) / <alpha-value>)',
        },
        outline: {
          DEFAULT: 'rgb(var(--outline-rgb) / <alpha-value>)',
          strong: 'rgb(var(--outline-strong-rgb) / <alpha-value>)',
        },
        'text-primary': 'rgb(var(--text-primary-rgb) / <alpha-value>)',
        'text-secondary': 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
        'chart-threshold': 'rgb(var(--chart-threshold-rgb) / <alpha-value>)',
        primary: {
          DEFAULT: 'rgb(var(--primary-rgb) / <alpha-value>)',
          hover: 'rgb(var(--primary-hover-rgb) / <alpha-value>)',
          text: 'rgb(var(--primary-text-rgb) / <alpha-value>)',
          container: 'rgb(var(--primary-container-rgb) / <alpha-value>)',
          foreground: 'rgb(var(--on-primary-rgb) / <alpha-value>)',
        },
        'on-primary': 'rgb(var(--on-primary-rgb) / <alpha-value>)',
        'on-success': 'rgb(var(--on-success-rgb) / <alpha-value>)',
        'on-error': 'rgb(var(--on-error-rgb) / <alpha-value>)',
        'on-warning': 'rgb(var(--on-warning-rgb) / <alpha-value>)',
        'cta-neutral': {
          bg: 'rgb(var(--cta-neutral-bg-rgb) / <alpha-value>)',
          text: 'rgb(var(--cta-neutral-text-rgb) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--success-rgb) / <alpha-value>)',
          on: 'rgb(var(--on-success-rgb) / <alpha-value>)',
          container: 'rgb(var(--success-container-rgb) / <alpha-value>)',
          'on-container': 'rgb(var(--on-success-container-rgb) / <alpha-value>)',
        },
        error: {
          DEFAULT: 'rgb(var(--error-rgb) / <alpha-value>)',
          on: 'rgb(var(--on-error-rgb) / <alpha-value>)',
          container: 'rgb(var(--error-container-rgb) / <alpha-value>)',
          'on-container': 'rgb(var(--on-error-container-rgb) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--warning-rgb) / <alpha-value>)',
          text: 'rgb(var(--warning-text-rgb) / <alpha-value>)',
          on: 'rgb(var(--on-warning-rgb) / <alpha-value>)',
          container: 'rgb(var(--warning-container-rgb) / <alpha-value>)',
          'on-container': 'rgb(var(--on-warning-container-rgb) / <alpha-value>)',
        },

        // Aliases legados (mantidos até a Etapa 8 sem introduzir degraus de cinza)
        bg: 'rgb(var(--surface-rgb) / <alpha-value>)',
        'text-tertiary': 'rgb(var(--text-secondary-rgb) / <alpha-value>)',
        border: {
          DEFAULT: 'rgb(var(--outline-rgb) / <alpha-value>)',
          strong: 'rgb(var(--outline-strong-rgb) / <alpha-value>)',
        },
        correct: {
          text: 'rgb(var(--on-success-container-rgb) / <alpha-value>)',
          tint: 'rgb(var(--success-container-rgb) / <alpha-value>)',
        },
        incorrect: {
          text: 'rgb(var(--on-error-container-rgb) / <alpha-value>)',
          tint: 'rgb(var(--error-container-rgb) / <alpha-value>)',
        },
        review: {
          text: 'rgb(var(--on-warning-container-rgb) / <alpha-value>)',
          tint: 'rgb(var(--warning-container-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['"Schibsted Grotesk"', 'system-ui', '-apple-system', 'sans-serif'],
        sans: ['"Reddit Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"Spline Sans Mono"', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        badge: '4px',
        card: '6px',
        max: '8px',
      },
      boxShadow: {
        elevated: 'none',
        none: 'none',
      },
      spacing: {
        18: '4.5rem',
      },
    },
  },
  plugins: [],
};

export default config;

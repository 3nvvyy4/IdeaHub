/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#2A5C8A',
          hover: '#224B70',
        },
        page: '#F7F8FA',
        surface: '#FFFFFF',
        line: '#E5E7EB',
        ink: '#1F2937',
        muted: '#6B7280',
        success: '#16A34A',
        warning: '#D97706',
        danger: '#DC2626',
      },
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(31 41 55 / 0.04), 0 1px 3px 0 rgb(31 41 55 / 0.06)',
      },
    },
  },
  plugins: [],
}

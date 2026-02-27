/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Command Center Palette
        'cc-bg':       '#020617', // slate-950
        'cc-surface':  '#0f172a', // slate-900
        'cc-border':   '#1e293b', // slate-800
        'cc-muted':    '#334155', // slate-700
        'cc-text':     '#e2e8f0', // slate-200
        'cc-subtext':  '#94a3b8', // slate-400
        'cc-blue':     '#3b82f6', // blue-500
        'cc-blue-dim': '#1d4ed8', // blue-700
        'cc-emerald':  '#10b981', // emerald-500
        'cc-amber':    '#f59e0b', // amber-500
        'cc-red':      '#ef4444', // red-500
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow':  'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
      },
    },
  },
  plugins: [],
};

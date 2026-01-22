import type { Config } from 'tailwindcss'

const config: Config = {
    content: [
        './app/**/*.{js,ts,jsx,tsx,mdx}',
    ],
    theme: {
        extend: {
            colors: {
                'slate': {
                    '50': '#f8fafc',
                    '100': '#f1f5f9',
                    '200': '#e2e8f0',
                    '300': '#cbd5e1',
                    '400': '#94a3b8',
                    '500': '#64748b',
                    '600': '#475569',
                    '700': '#334155',
                    '800': '#1e293b',
                    '900': '#0f172a',
                },
                'viz': {
                    bg: {
                        start: '#2d3f72', // radial gradient start
                        end: '#101a33',   // radial gradient end
                    },
                    panel: {
                        bg: 'rgba(10, 16, 30, 0.88)',
                        border: 'rgba(91, 160, 255, 0.35)',
                        shadow: 'rgba(0, 0, 0, 0.45)',
                    },
                    grid: {
                        bg: 'rgba(18, 26, 48, 0.85)',
                        cell: 'rgba(255, 255, 255, 0.05)',
                        active: 'rgba(91, 160, 255, 0.65)',
                    }
                }
            },
            backgroundImage: {
                'viz-gradient': 'radial-gradient(circle at 20% 20%, #2d3f72, #101a33 65%)',
            },
            boxShadow: {
                'viz-panel': '0 18px 45px rgba(0, 0, 0, 0.45)',
                'viz-grid': 'inset 0 0 12px rgba(0, 0, 0, 0.55)',
            },
            backdropBlur: {
                'viz': '18px',
            }
        },
    },
    plugins: [],
}
export default config

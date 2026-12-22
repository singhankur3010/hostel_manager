/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1B2436',
        paper: '#F2F4F1',
        slate: '#5B6472',
        brass: '#C68A2E',
        'brass-light': '#E9D3A4',
        moss: '#3F7D58',
        'moss-light': '#D7E7DC',
        rust: '#B0473E',
        'rust-light': '#EED3D0'
      },
      fontFamily: {
        display: ['"Zilla Slab"', 'serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace']
      },
      boxShadow: {
        plate: '0 2px 0 rgba(27,36,54,0.06), 0 8px 20px -8px rgba(27,36,54,0.25)',
        'plate-hover': '0 2px 0 rgba(27,36,54,0.08), 0 14px 28px -10px rgba(27,36,54,0.35)'
      }
    }
  },
  plugins: []
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        maroon: {
          DEFAULT: '#9C1A33',
          dark: '#7C1228',
          light: '#C23A52',
          50: '#FDF2F4',
        },
        green: {
          DEFAULT: '#187248',
          dark: '#0F5334',
          light: '#21955F',
          50: '#F0F8F4',
        },
        gold: {
          DEFAULT: '#F7C246',
          dark: '#D9A52C',
          light: '#FBD97E',
          50: '#FEF8E9',
        },
        ivory: '#FAF6EF',
        cream: '#FBF7F1',
        ink: '#232323',
      },
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(35, 35, 35, 0.18)',
        cardHover: '0 24px 50px -12px rgba(35, 35, 35, 0.3)',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(180deg, rgba(20,20,20,0.55) 0%, rgba(20,20,20,0.15) 40%, rgba(20,20,20,0.65) 100%)',
        'gold-gradient': 'linear-gradient(135deg, #F7C246 0%, #FBD97E 50%, #F7C246 100%)',
      },
    },
  },
  plugins: [],
};

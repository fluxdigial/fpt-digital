module.exports = {
  content: ['./public/index.html', './public/js/**/*.js'],
  theme: { extend: {
    fontFamily: { sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'] },
    colors: { fpt: { orange: '#F27125', orangeDark: '#D95D14', blue: '#0056B3', blueDark: '#003E82' } }
  } }
};

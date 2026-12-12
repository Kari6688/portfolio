// Tailwind runs for the prototype playground only: the one stylesheet that
// asks for it is src/app/playground/playground.css. Every other stylesheet
// on the site has no Tailwind directives and passes through untouched.
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;

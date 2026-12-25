import next from 'eslint-config-next/core-web-vitals';
const config = [
  ...next,
  { ignores: ['.next/**', 'node_modules/**'] },
  { rules: {
    '@next/next/no-img-element': 'off', // photos are private and cookie-authenticated, so the image optimiser cannot fetch them
    '@next/next/no-location-assign-relative-destination': 'off', // full reloads are deliberate when the session changes
  } },
];
export default config;

const headers = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
];
const config = {
  poweredByHeader: false,
  devIndicators: false, // the badge covers the Home tab on phones
  allowedDevOrigins: ['192.168.*.*'], // lets a phone on the same Wi-Fi use `npm run dev`
  serverExternalPackages: ['mongoose'],
  turbopack: { root: import.meta.dirname },
  headers: async () => [{ source: '/(.*)', headers }],
};
export default config;

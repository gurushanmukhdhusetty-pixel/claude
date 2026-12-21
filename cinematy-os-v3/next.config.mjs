export default {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Every screen is one static page, so opening the app costs a single function call.
  async rewrites() { return [{ source: '/:a(today|events|content|spaces|people)/:b*', destination: '/' }]; },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};

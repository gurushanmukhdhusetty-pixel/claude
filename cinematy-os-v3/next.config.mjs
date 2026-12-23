// One name for this build, the same in the app and on the server, so an open app can tell when a newer one is live.
process.env.COS_BUILD ||= Date.now().toString(36);
export default {
  env: { BUILD: process.env.COS_BUILD },
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Every screen is one static page, so opening the app costs a single function call.
  async rewrites() { return [{ source: '/:a(today|events|content|spaces|people|files|meetings)/:b*', destination: '/' }]; },
  // v2 addresses that people may have bookmarked.
  async redirects() {
    return [['/login', '/'], ['/account', '/'], ['/boards/:id*', '/'], ['/projects', '/events'], ['/teams', '/spaces'], ['/directory', '/people'], ['/accounts', '/people']]
      .map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Frame-Options', value: 'DENY' }, { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};

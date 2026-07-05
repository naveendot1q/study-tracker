/** @type {import('next').NextConfig} */
const nextConfig = {
  // Make sure browsers always check for a fresh service worker instead of
  // caching an old one indefinitely (a common source of "my PWA update
  // never shows up" bugs).
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
    ]
  },
}

export default nextConfig

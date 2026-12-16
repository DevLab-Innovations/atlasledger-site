/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static legal pages live in public/<page>/index.html (copied from docs/).
  // Serve them at clean URLs, e.g. https://summaledgerapp.com/privacy
  async rewrites() {
    return [
      { source: '/privacy', destination: '/privacy/index.html' },
      { source: '/terms', destination: '/terms/index.html' },
      { source: '/support', destination: '/support/index.html' },
    ];
  },
};

export default nextConfig;

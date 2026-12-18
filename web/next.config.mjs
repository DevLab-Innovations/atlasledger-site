/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static marketing and legal pages live in public/<page>/index.html (copied from docs/).
  // Serve them at clean URLs, e.g. https://summaledgerapp.com/privacy
  async rewrites() {
    return [
      // Landing page (copied from docs/index.html) is the site's home page.
      { source: '/', destination: '/home/index.html' },
      { source: '/privacy', destination: '/privacy/index.html' },
      { source: '/terms', destination: '/terms/index.html' },
      { source: '/support', destination: '/support/index.html' },
    ];
  },
};

export default nextConfig;

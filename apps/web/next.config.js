const isLoopbackHostname = (hostname) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'

const validateLocalEndpoint = (value, variableName) => {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${variableName} must use a local endpoint in development`)
  }

  if (url.protocol !== 'http:' || !isLoopbackHostname(url.hostname)) {
    throw new Error(`${variableName} must use a local endpoint in development`)
  }
}

const appMode = process.env.MODE || process.env.NODE_ENV
if (appMode === 'development') {
  validateLocalEndpoint(process.env.NEXT_PUBLIC_CDN_URL, 'NEXT_PUBLIC_CDN_URL')
}

const cdnUrl = process.env.NEXT_PUBLIC_CDN_URL
const cdnRemotePattern = cdnUrl
  ? {
      protocol: new URL(cdnUrl).protocol.replace(':', ''),
      hostname: new URL(cdnUrl).hostname,
      port: new URL(cdnUrl).port,
      pathname: `${new URL(cdnUrl).pathname.replace(/\/$/, '')}/**`,
    }
  : {
      protocol: 'https',
      hostname: 'localhost',
      port: '',
      pathname: '/',
    }

/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: false,
  productionBrowserSourceMaps: false,
  experimental: {
    serverSourceMaps: false,
    optimizePackageImports: ['@phosphor-icons/react/dist/ssr'],
  },
  pageExtensions: ['js', 'jsx', 'mdx', 'ts', 'tsx'],
  images: {
    remotePatterns: [cdnRemotePattern],
    // The development CDN is always a loopback endpoint (validated above), which the optimizer blocks by default.
    ...(appMode === 'development' ? { dangerouslyAllowLocalIP: true } : {}),
  },
  env: {
    NEXT_PUBLIC_CDN_URL: process.env.NEXT_PUBLIC_CDN_URL,
    // Without this, the browser has no `MODE` and the client falls back to `development`.
    // Next skips an unset value, so a build without `MODE` keeps reading it at runtime.
    MODE: process.env.MODE,
  },
  output: 'standalone',
  headers: async () => {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'no-referrer-when-downgrade',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), usb=(), payment=()',
          },
        ],
      },
    ]
  },
}

module.exports = nextConfig

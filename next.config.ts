import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Fully static: `next build` writes plain HTML/JS to out/. No server is needed.
  output: 'export',
  trailingSlash: true,
  // The dev badge sits on top of the mobile bottom navigation.
  devIndicators: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig

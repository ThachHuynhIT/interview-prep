import type { NextConfig } from 'next'

// GitHub Pages serves the site from /<repo>/. The deploy workflow sets PAGES_BASE_PATH;
// locally it is empty so `pnpm dev` stays at http://localhost:5320/.
const basePath = process.env.PAGES_BASE_PATH || undefined

const nextConfig: NextConfig = {
  // Fully static: `next build` writes plain HTML/JS to out/. No server is needed.
  output: 'export',
  basePath,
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

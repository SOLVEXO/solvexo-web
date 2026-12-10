import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import type { Plugin } from 'vite'
import fs from 'fs'
import { buildRobotsTxt, buildSitemapXml } from './src/seo/publicPages'
import { prerenderAll } from './src/seo/prerender'

/** Writes robots.txt and sitemap.xml for Solvexo's public site into the build (Vercel serves them before the SPA fallback). */
function seoFiles(): Plugin {
  return {
    name: 'solvexo-seo-files',
    apply: 'build',
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemapXml(today) })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobotsTxt() })
    },
    // After index.html is written: one copy per public page with its own head tags and plain-HTML content
    // (served by middleware.ts), so search engines get page-specific HTML without running JavaScript.
    writeBundle(options) {
      const dir = options.dir ?? path.resolve(__dirname, 'dist')
      const template = fs.readFileSync(path.join(dir, 'index.html'), 'utf8')
      for (const [file, html] of prerenderAll(template)) {
        fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
        fs.writeFileSync(path.join(dir, file), html)
      }
    },
  }
}

// `isSsrBuild` = the server bundle for storefront rendering (`vite build --ssr src/entry-server.tsx --outDir dist-ssr`, see vercel.json).
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss(), ...(isSsrBuild ? [] : [seoFiles()])],
  // The server bundle must be self-contained: the serverless function ships only what the bundle contains.
  ssr: isSsrBuild ? { noExternal: true } : undefined,
  server: {
    port: 3000,
    // Store subdomains (`hello.localhost:3000`) are a real, separate host
    // Vite would otherwise reject outright ("This host is not allowed") —
    // see the storefront subdomain router in `src/router/index.tsx`.
    allowedHosts: ['.localhost'],
  },
  build: {
    // The browser build writes a manifest so the edge function can link a theme's stylesheet + scripts before the page loads.
    manifest: !isSsrBuild,
    copyPublicDir: !isSsrBuild,
    rollupOptions: {
      output: {
        // Heavy libraries get their own long-cached chunks so the app shell stays small and a deploy does not re-download them.
        manualChunks(id: string) {
          if (isSsrBuild || !id.includes('node_modules')) return undefined;
          const pkg = id.split('node_modules/').pop()?.split('/')[0] ?? '';
          if (['react', 'react-dom', 'react-router', 'react-router-dom', 'scheduler'].includes(pkg)) return 'vendor-react';
          // Charts and Stripe are NOT grouped here any more: a named group also captured small shared pieces the
          // public pages need (part of React, prop-types), so the whole charts and Stripe bundles downloaded with the
          // home page. Left alone, the bundler keeps them in the lazy chunks of the dashboard and checkout pages.
          // ~140 one-icon files used to be requested one by one (and preloaded in the head, competing with the hero picture): one chunk instead.
          if (pkg === 'lucide-react') return 'vendor-icons';
          if (['socket.io-client', 'engine.io-client', 'socket.io-parser'].includes(pkg)) return 'vendor-socket';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}))

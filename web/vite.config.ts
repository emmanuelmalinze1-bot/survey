import dns from 'dns'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import type { Plugin, UserConfig } from 'vite'
import { defineConfig } from 'vite'

import redwood from '@redwoodjs/vite'

// So that Vite will load on localhost instead of `127.0.0.1`.
// See: https://vitejs.dev/config/server-options.html#server-host.
dns.setDefaultResultOrder('verbatim')

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
)

const htmlPages = new Set([
  path.join(repoRoot, 'index.html'),
  path.join(repoRoot, 'admin-login.html'),
  path.join(repoRoot, 'dashboard.html'),
])

const allowedAssetDirs = [
  path.join(repoRoot, 'css') + path.sep,
  path.join(repoRoot, 'js') + path.sep,
]

const mimeTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
}

function serveHighPostingJobsSite(): Plugin {
  return {
    name: 'serve-high-posting-jobs-site',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url) return next()

        let pathname: string
        try {
          pathname = decodeURIComponent(
            new URL(req.url, 'http://localhost').pathname
          )
        } catch {
          return next()
        }

        if (pathname === '/' || pathname === '/index.html') {
          pathname = '/index.html'
        } else if (
          pathname === '/admin-login' ||
          pathname === '/admin-login/'
        ) {
          pathname = '/admin-login.html'
        } else if (pathname === '/dashboard' || pathname === '/dashboard/') {
          pathname = '/dashboard.html'
        }

        const filePath = path.resolve(repoRoot, pathname.replace(/^\/+/, ''))
        const isPage = htmlPages.has(filePath)
        const isAsset = allowedAssetDirs.some((dir) =>
          filePath.startsWith(dir)
        )

        if (!isPage && !isAsset) return next()

        let stat: fs.Stats
        try {
          stat = fs.statSync(filePath)
        } catch {
          return next()
        }

        if (!stat.isFile()) return next()

        const ext = path.extname(filePath).toLowerCase()
        res.statusCode = 200
        res.setHeader(
          'Content-Type',
          mimeTypes[ext] || 'application/octet-stream'
        )
        res.setHeader('Cache-Control', 'no-cache')
        fs.createReadStream(filePath).pipe(res)
      })
    },
  }
}

const viteConfig: UserConfig = {
  plugins: [serveHighPostingJobsSite(), redwood()],
}

export default defineConfig(viteConfig)

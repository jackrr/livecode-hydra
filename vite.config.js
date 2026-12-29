import { defineConfig } from 'vite'
import fs from 'node:fs/promises'
import path from 'node:path'

const SKETCH_DIR = path.resolve('sketches')
const NAME = /^[\w.-]+$/

function sketchApi() {
  return {
    name: 'sketch-api',
    configureServer(server) {
      server.middlewares.use('/api/sketches', async (req, res) => {
        const name = decodeURIComponent(req.url.slice(1)).replace(/\.js$/, '')
        try {
          if (!name && req.method === 'GET') {
            const files = await fs.readdir(SKETCH_DIR)
            res.setHeader('Content-Type', 'application/json')
            return res.end(JSON.stringify(files.filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)).sort()))
          }
          if (!NAME.test(name)) {
            res.statusCode = 400
            return res.end('invalid name')
          }
          const file = path.join(SKETCH_DIR, `${name}.js`)
          if (req.method === 'GET') {
            res.setHeader('Content-Type', 'text/plain')
            return res.end(await fs.readFile(file, 'utf8'))
          }
          if (req.method === 'PUT') {
            let body = ''
            for await (const chunk of req) body += chunk
            await fs.mkdir(SKETCH_DIR, { recursive: true })
            await fs.writeFile(file, body)
            return res.end('ok')
          }
          res.statusCode = 405
          res.end()
        } catch (e) {
          res.statusCode = e.code === 'ENOENT' ? 404 : 500
          res.end(e.message)
        }
      })
    },
  }
}

export default defineConfig({
  define: { global: 'globalThis' },
  plugins: [sketchApi()],
  server: { watch: { ignored: ['**/sketches/**'] } },
})

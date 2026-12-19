import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Serves /api/chat and /api/info during `npm run dev` from the same code the
// Vercel functions in api/ use, so no separate server is needed locally.
function devApi() {
  return {
    name: 'dev-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0]
        if (url !== '/api/chat' && url !== '/api/info') return next()
        try {
          const mod = await server.ssrLoadModule('/server/pipeline.js')
          let response
          if (url === '/api/info') {
            response = new Response(JSON.stringify(mod.describe()), { headers: { 'content-type': 'application/json' } })
          } else {
            const chunks = []
            for await (const c of req) chunks.push(c)
            const headers = new Headers()
            for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
            const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
            response = await mod.handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined }))
          }
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          if (response.body) for await (const chunk of response.body) res.write(chunk)
          res.end()
        } catch (err) {
          server.ssrFixStacktrace(err)
          console.error(err)
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'The dev API failed. See the terminal.' }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Make .env.local values (API keys) visible to the server code in dev.
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return { plugins: [react(), devApi()] }
})

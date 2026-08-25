import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { generateMealPlanWithGemini } from './api/gerar-plano.js'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (env.GOOGLE_API_KEY) process.env.GOOGLE_API_KEY = env.GOOGLE_API_KEY
  if (env.GEMINI_API_KEY) process.env.GEMINI_API_KEY = env.GEMINI_API_KEY

  return {
    plugins: [
      react(),
      {
        name: 'api-serverless-dev-middleware',
        configureServer(server) {
          server.middlewares.use('/api/gerar-plano', async (req, res) => {
            if (req.method === 'POST') {
              let body = ''
              req.on('data', chunk => {
                body += chunk
              })
              req.on('end', async () => {
                try {
                  const parsed = JSON.parse(body || '{}')
                  const result = await generateMealPlanWithGemini(parsed.paciente)
                  res.setHeader('Content-Type', 'application/json')
                  res.statusCode = 200
                  res.end(JSON.stringify(result))
                } catch (err) {
                  console.error('Erro no dev middleware /api/gerar-plano:', err)
                  res.setHeader('Content-Type', 'application/json')
                  res.statusCode = 500
                  res.end(JSON.stringify({ error: err.message || 'Erro ao gerar plano com IA.' }))
                }
              })
            } else {
              res.statusCode = 405
              res.end('Method Not Allowed')
            }
          })
        },
      },
    ],
    server: {
      port: 3000,
      open: false,
    },
  }
})

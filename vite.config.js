import express from 'express'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createApiRouter } from './server/api.js'

function clinicApiPlugin() {
  const apiApp = express()
  apiApp.use((req, res, next) => {
    res.on('finish', () => {
      console.log(`[API] ${req.method} /api${req.url} -> ${res.statusCode}`)
    })
    next()
  })
  apiApp.use(createApiRouter())

  return {
    name: 'dr-publio-clinic-api',
    configureServer(server) {
      server.middlewares.use('/api', apiApp)
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), clinicApiPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
    cors: true,
  },
})

import express from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApiRouter } from './api.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '../dist')
const publicDir = path.resolve(__dirname, '../public')

const app = express()

app.use((req, res, next) => {
  res.on('finish', () => {
    console.log(`[SERVER] ${req.method} ${req.originalUrl} -> ${res.statusCode}`)
  })
  next()
})

app.use('/api', createApiRouter())
app.use(express.static(distDir, { maxAge: '1h' }))
app.use(express.static(publicDir, { maxAge: '1h' }))
app.use((_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'))
})

const PORT = Number(process.env.PORT) || 3000
app.listen(PORT, () => {
  console.log(`Consultorio Dr. Publio Alvarado running on http://localhost:${PORT}`)
})

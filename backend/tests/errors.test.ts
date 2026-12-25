import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'
import { allowedOrigins } from '../src/config/cors.js'

const app = createApp()

describe('Unknown routes', () => {
  it('returns a consistent 404 JSON body', async () => {
    const response = await request(app).get(`${env.API_PREFIX}/does-not-exist`)

    expect(response.status).toBe(404)
    expect(response.body).toMatchObject({ success: false })
    expect(response.body.message).toContain('not found')
  })

  it('never leaks a stack trace on operational errors', async () => {
    const response = await request(app).get(`${env.API_PREFIX}/does-not-exist`)

    expect(response.body).not.toHaveProperty('stack')
  })
})

describe('Malformed requests', () => {
  it('rejects invalid JSON bodies with 400', async () => {
    const response = await request(app)
      .post(`${env.API_PREFIX}/health`)
      .set('Content-Type', 'application/json')
      .send('{"broken": ')

    expect(response.status).toBe(400)
    expect(response.body).toMatchObject({
      success: false,
      message: 'Malformed JSON in request body',
    })
  })
})

describe('CORS', () => {
  it('allows the configured frontend origin', async () => {
    const origin = allowedOrigins[0] ?? 'http://localhost:5173'

    const response = await request(app).get(`${env.API_PREFIX}/health`).set('Origin', origin)

    expect(response.status).toBe(200)
    expect(response.headers['access-control-allow-origin']).toBe(origin)
  })

  it('rejects an unknown origin with 403', async () => {
    const response = await request(app)
      .get(`${env.API_PREFIX}/health`)
      .set('Origin', 'https://not-allowed.example.com')

    expect(response.status).toBe(403)
    expect(response.body).toMatchObject({ success: false })
  })
})

describe('Security headers', () => {
  it('applies Helmet defaults and hides the framework', async () => {
    const response = await request(app).get(`${env.API_PREFIX}/health`)

    expect(response.headers).toHaveProperty('x-content-type-options', 'nosniff')
    expect(response.headers['x-powered-by']).toBeUndefined()
  })
})

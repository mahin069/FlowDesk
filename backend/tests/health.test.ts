import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { env } from '../src/config/env.js'

const app = createApp()

describe(`GET ${env.API_PREFIX}/health`, () => {
  it('responds with 200 and the expected payload', async () => {
    const response = await request(app).get(`${env.API_PREFIX}/health`)

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      success: true,
      message: 'FlowDesk API is running',
      status: 'healthy',
    })
  })

  it('returns a JSON content type', async () => {
    const response = await request(app).get(`${env.API_PREFIX}/health`)

    expect(response.headers['content-type']).toMatch(/application\/json/)
  })
})

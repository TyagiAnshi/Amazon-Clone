import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { connect, disconnect } from './db.js'
import Product from './models/Product.js'
import User from './models/User.js'
import { products } from '../../Frontend/Amazon-Clone/src/data/products.js'

const ORIGIN = 'http://localhost:5174'
const env = { JWT_SECRET: 'x'.repeat(40), CLIENT_ORIGIN: ORIGIN, MONGODB_URI: 'unused' }
let mongo, app
const asha = { name: 'Asha Rao', email: 'Asha@Example.com', password: 'correct-horse' }

beforeAll(async () => {
  mongo = await MongoMemoryServer.create()
  await connect(mongo.getUri())
  app = createApp(loadConfig(env), { limit: false })
}, 120000)
afterAll(async () => {
  await disconnect()
  await mongo.stop()
})
beforeEach(async () => {
  await User.deleteMany({})
  await Product.deleteMany({})
  await Product.insertMany(products)
})

describe('config', () => {
  it('names the bad variables but never prints their values', () => {
    expect(() => loadConfig({ ...env, JWT_SECRET: 'short-secret' })).toThrow('JWT_SECRET')
    try { loadConfig({ ...env, JWT_SECRET: 'short-secret' }) } catch (e) { expect(e.message).not.toContain('short-secret') }
    expect(() => loadConfig({})).toThrow(/MONGODB_URI/)
  })
})

describe('config defaults', () => {
  it('treats blank PORT and TRUST_PROXY (as in a copied .env.example) as unset', () => {
    expect(loadConfig({ ...env, PORT: '', TRUST_PROXY: '' })).toMatchObject({ PORT: 4000, TRUST_PROXY: 0 })
    expect(() => loadConfig({ ...env, PORT: '0' })).toThrow('PORT')
  })
})

describe('auth', () => {
  it('registers, lower-cases the email, sets an httpOnly cookie and never returns the hash', async () => {
    const res = await request(app).post('/api/auth/register').send(asha)
    expect(res.status).toBe(201)
    expect(res.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com' })
    expect(JSON.stringify(res.body)).not.toMatch(/hash|correct-horse/i)
    expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i)
    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash')
    expect(stored.passwordHash).not.toContain('correct-horse')
  })

  it('rejects invalid input, unknown fields and duplicates', async () => {
    expect((await request(app).post('/api/auth/register').send({ ...asha, password: 'short' })).status).toBe(400)
    expect((await request(app).post('/api/auth/register').send({ ...asha, email: 'nope' })).status).toBe(400)
    expect((await request(app).post('/api/auth/register').send({ ...asha, isAdmin: true })).status).toBe(400)
    expect((await request(app).post('/api/auth/register').send({ ...asha, email: { $ne: '' } })).status).toBe(400)
    await request(app).post('/api/auth/register').send(asha)
    const dup = await request(app).post('/api/auth/register').send({ ...asha, email: 'asha@example.com' })
    expect(dup.status).toBe(409)
    expect(dup.body.error.code).toBe('EMAIL_TAKEN')
  })

  it('logs in with the right password only, with the same message for unknown email and wrong password', async () => {
    await request(app).post('/api/auth/register').send(asha)
    expect((await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'correct-horse' })).status).toBe(200)
    const wrong = await request(app).post('/api/auth/login').send({ email: 'asha@example.com', password: 'wrong-password' })
    const unknown = await request(app).post('/api/auth/login').send({ email: 'who@example.com', password: 'wrong-password' })
    expect(wrong.status).toBe(401)
    expect(unknown.body).toEqual(wrong.body)
  })

  it('/me needs a valid cookie; logout clears it', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401)
    expect((await request(app).get('/api/auth/me').set('Cookie', 'token=garbage')).status).toBe(401)
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(asha)
    expect((await agent.get('/api/auth/me')).body.user.email).toBe('asha@example.com')
    expect((await agent.post('/api/auth/logout')).status).toBe(204)
    expect((await agent.get('/api/auth/me')).status).toBe(401)
  })

  it('rate-limits repeated attempts when limiting is on', async () => {
    const limited = createApp(loadConfig(env))
    let last
    for (let i = 0; i < 21; i++) last = await request(limited).post('/api/auth/login').send({ email: 'a@b.co', password: 'password1' })
    expect(last.status).toBe(429)
  })
})

describe('products', () => {
  it('lists, searches and filters', async () => {
    expect((await request(app).get('/api/products')).body.products).toHaveLength(products.length)
    const hit = await request(app).get('/api/products').query({ q: 'airpods' })
    expect(hit.body.products.map((p) => p.title)).toContain('Apple AirPods Max')
    expect((await request(app).get('/api/products').query({ category: 'Tablets' })).body.products.every((p) => p.category === 'Tablets')).toBe(true)
  })

  it('filters groceries by subcategory, and an unknown or injected value matches nothing', async () => {
    const dairy = (await request(app).get('/api/products').query({ category: 'Groceries', subcategory: 'dairy-eggs' })).body.products
    expect(dairy.map((p) => p.title).sort()).toEqual(['Eggs', 'Milk'])
    const frozen = (await request(app).get('/api/products').query({ subcategory: 'frozen' })).body.products
    expect(frozen.map((p) => p.title)).toContain('Ice Cream')
    expect(dairy.every((p) => p.subcategory === 'dairy-eggs')).toBe(true)
    expect((await request(app).get('/api/products').query({ subcategory: 'nope' })).body.products).toHaveLength(0)
    expect((await request(app).get('/api/products?subcategory[$ne]=x')).body.products).toHaveLength(products.length)
    expect((await request(app).get('/api/products').query({ subcategory: 'x'.repeat(41) })).status).toBe(400)
  })

  it('treats search text literally and cannot be used to inject operators', async () => {
    expect((await request(app).get('/api/products').query({ q: '.*' })).body.products).toHaveLength(0)
    // Express does not build objects from brackets, so no operator can reach the database: the key is ignored and nothing is filtered
    const injected = await request(app).get('/api/products?q[$ne]=x')
    expect(injected.status).toBe(200)
    expect(injected.body.products).toHaveLength(products.length)
    expect((await request(app).get('/api/products?q=a&q=b')).status).toBe(400) // repeated key becomes an array, which is not a string
  })

  it('returns one product by id, and 404 for unknown or malformed ids', async () => {
    const ok = await request(app).get('/api/products/1')
    expect(ok.body.product).toMatchObject({ id: 1, title: 'Apple AirPods Max' })
    expect(ok.body.product._id).toBeUndefined()
    for (const id of ['999', '1abc', '0', '%3Cscript%3E']) expect((await request(app).get(`/api/products/${id}`)).status).toBe(404)
  })
})

describe('app', () => {
  it('answers health, unknown routes and bad JSON with the standard error shape', async () => {
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' })
    expect((await request(app).get('/api/nope')).body.error.code).toBe('NOT_FOUND')
    const bad = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops')
    expect(bad.status).toBe(400)
    expect(bad.body.error.code).toBe('INVALID_BODY')
  })

  it('allows only the frontend origin and sends security headers', async () => {
    const ok = await request(app).get('/api/health').set('Origin', ORIGIN)
    expect(ok.headers['access-control-allow-origin']).toBe(ORIGIN)
    const other = await request(app).get('/api/health').set('Origin', 'http://evil.example')
    expect(other.headers['access-control-allow-origin']).toBe(ORIGIN) // never the caller's origin, so browsers block evil.example
    expect(ok.headers['x-content-type-options']).toBe('nosniff')
    expect(ok.headers['x-powered-by']).toBeUndefined()
  })
})

describe('behind a reverse proxy', () => {
  const attempts = async (proxyEnv) => {
    const proxied = createApp(loadConfig({ ...env, ...proxyEnv }))
    const codes = []
    for (let i = 1; i <= 21; i++) codes.push((await request(proxied).post('/api/auth/login').set('X-Forwarded-For', `10.0.0.${i}`).send({ email: 'nobody@example.com', password: 'wrong-password' })).status)
    return codes
  }
  it('ignores X-Forwarded-For when no proxy is configured, so a client cannot dodge the limit', async () => {
    expect((await attempts({})).at(-1)).toBe(429)
  })
  it('limits each visitor separately once the proxy count is set', async () => {
    expect(await attempts({ TRUST_PROXY: '1' })).not.toContain(429)
  })
  it('rejects a bad TRUST_PROXY value', () => {
    expect(() => loadConfig({ ...env, TRUST_PROXY: '-1' })).toThrow('TRUST_PROXY')
  })
})

// Owner lock for /api/garmin/sync (decisions.md 2026-12-15).
// Run: npm test   (node --test, no extra dependencies)
//
// Fake Supabase + fake Garmin: proves that only GARMIN_OWNER_USER_ID can make
// the route call Garmin or write anything, and that the owner still syncs.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHandler } from '../api/garmin/sync.js'

const OWNER = '11111111-2222-4333-8444-555555555555'
const OTHER = '99999999-8888-4777-8666-555555555555'
const JWT_FOR = { 'jwt-owner': OWNER, 'jwt-other': OTHER }

/** Fake Supabase: getUser maps a JWT to a user; every table call is recorded. */
function fakeSupabase() {
  const calls = []
  const createClientImpl = () => ({
    auth: {
      getUser: async (jwt) =>
        JWT_FOR[jwt] ? { data: { user: { id: JWT_FOR[jwt] } }, error: null } : { data: null, error: { message: 'bad jwt' } },
    },
    from(table) {
      const q = {
        select: (cols) => (calls.push({ table, op: 'select', cols }), q),
        eq: () => q,
        gte: () => q,
        lte: () => q,
        maybeSingle: async () => ({ data: null, error: null }),
        upsert: async (rows) => (calls.push({ table, op: 'upsert', rows }), { error: null }),
        then: (resolve) => resolve({ data: [], error: null }),
      }
      return q
    },
  })
  return { calls, createClientImpl, writes: () => calls.filter((c) => c.op === 'upsert') }
}

/** Fake Garmin: a token, then an empty list for every data endpoint. */
function fakeGarmin() {
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(url)
    const body = url.includes('/token') ? { access_token: 'tok_' + 'x'.repeat(30) } : []
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  return { calls, fetchImpl }
}

const BASE_ENV = {
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'anon',
  GARMIN_PERSONAL_API_KEY: 'personal-key',
}

async function call({ env, jwt, method = 'POST', url = '/api/garmin/sync' }) {
  const db = fakeSupabase()
  const garmin = fakeGarmin()
  const handler = createHandler({
    env,
    fetchImpl: garmin.fetchImpl,
    createClientImpl: db.createClientImpl,
    now: () => new Date('2026-12-15T06:00:00Z'),
  })
  const res = {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(k, v) {
      this.headers[k] = v
    },
    end(b) {
      this.body = b
    },
  }
  await handler(
    { method, url, headers: { authorization: `Bearer ${jwt}` }, body: method === 'POST' ? { today: '2026-12-15' } : undefined },
    res,
  )
  return { status: res.statusCode, json: JSON.parse(res.body), garmin, db }
}

test('another login is refused before Garmin is called or anything is written', async () => {
  const r = await call({ env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: OWNER }, jwt: 'jwt-other' })
  assert.equal(r.status, 403)
  assert.deepEqual(r.json, { error: 'garmin_not_owner' })
  assert.equal(r.garmin.calls.length, 0, 'Garmin must not be called')
  assert.equal(r.db.calls.length, 0, 'no table reads or writes')
})

test('another login cannot use the endpoint check (?probe=1) either', async () => {
  const r = await call({
    env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: OWNER },
    jwt: 'jwt-other',
    method: 'GET',
    url: '/api/garmin/sync?probe=1&today=2026-12-15',
  })
  assert.equal(r.status, 403)
  assert.equal(r.json.error, 'garmin_not_owner')
  assert.equal(r.garmin.calls.length, 0)
})

test('another login learns nothing about the key (refused even when the key is missing)', async () => {
  const noKey = { ...BASE_ENV }
  delete noKey.GARMIN_PERSONAL_API_KEY
  const r = await call({ env: { ...noKey, GARMIN_OWNER_USER_ID: OWNER }, jwt: 'jwt-other' })
  assert.equal(r.status, 403)
  assert.equal(r.json.error, 'garmin_not_owner')
})

test('no owner set: every login is refused (fails closed) and is shown only its own id', async () => {
  for (const [jwt, id] of [['jwt-owner', OWNER], ['jwt-other', OTHER]]) {
    const r = await call({ env: BASE_ENV, jwt })
    assert.equal(r.status, 503)
    assert.deepEqual(r.json, { error: 'garmin_owner_not_set', userId: id })
    assert.equal(r.garmin.calls.length, 0)
    assert.equal(r.db.calls.length, 0)
  }
})

test('a blank owner setting counts as not set', async () => {
  const r = await call({ env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: '   ' }, jwt: 'jwt-owner' })
  assert.equal(r.status, 503)
  assert.equal(r.json.error, 'garmin_owner_not_set')
})

test('signed-out callers still get 401 before the owner check', async () => {
  const r = await call({ env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: OWNER }, jwt: 'forged' })
  assert.equal(r.status, 401)
  assert.equal(r.json.error, 'not_signed_in')
  assert.equal(r.garmin.calls.length, 0)
})

test('the owner still syncs, and the id match ignores case and spaces', async () => {
  const r = await call({ env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: ` ${OWNER.toUpperCase()} ` }, jwt: 'jwt-owner' })
  assert.equal(r.status, 200, JSON.stringify(r.json))
  assert.equal(r.json.ok, true)
  assert.ok(r.garmin.calls.some((u) => u.includes('/token')), 'token fetched')
  assert.ok(r.garmin.calls.some((u) => u.includes('dailysummaries')), 'daily summary pulled')
  const state = r.db.writes().find((w) => w.table === 'health_sync_state')
  assert.ok(state, 'sync state saved')
  assert.equal(state.rows.user_id, OWNER, 'rows are written for the owner only')
})

test('the owner can still run the endpoint check', async () => {
  const r = await call({
    env: { ...BASE_ENV, GARMIN_OWNER_USER_ID: OWNER },
    jwt: 'jwt-owner',
    method: 'GET',
    url: '/api/garmin/sync?probe=1&today=2026-12-15',
  })
  assert.equal(r.status, 200)
  assert.equal(r.json.probe, true)
})

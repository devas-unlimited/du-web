import assert from 'node:assert/strict'
import test from 'node:test'
import { cacheDecision } from '../src/content/cache.js'

const stored = { version: 'state:3', savedAt: 1_000 }

test('fresh cache is kept only for the same published version inside the ttl', () => {
  assert.equal(cacheDecision({ stored, version: 'state:3', now: 2_000, ttl: 5_000, versionKnown: true }), 'fresh')
  assert.equal(cacheDecision({ stored, version: 'state:4', now: 2_000, ttl: 5_000, versionKnown: true }), 'refresh')
  assert.equal(cacheDecision({ stored, version: 'state:3', now: 9_000, ttl: 5_000, versionKnown: true }), 'refresh')
})

test('a failed version check may show the last public copy', () => {
  assert.equal(cacheDecision({ stored, version: null, now: 99_000, ttl: 5_000, versionKnown: false }), 'offline')
  assert.equal(cacheDecision({ stored: null, version: null, now: 0, versionKnown: false }), 'miss')
})

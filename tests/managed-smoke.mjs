/** Opt-in real first-use setup and teardown using shipped JS and public DSH processes. */
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { Context } from '@deepseek-ai/cordis'
import LocalSubprocess from '@deepseek-ai/dsh-subprocess-local'
import { WebRuntime } from '@deepseek-ai/dsh-web'
import * as plugin from '../lib/index.js'

const dir = await mkdtemp(join(tmpdir(), 'searxng-clean-'))
// Exercise the bundle's default mode without inheriting a developer's external instance.
delete process.env.SEARXNG_BASE_URL
const ctx = new Context()
let endpoint = ''
try {
  ctx.provide('profileContext', { dir })
  await ctx.plugin(LocalSubprocess)
  await ctx.plugin(WebRuntime, { searchProvider: 'searxng' })
  let fiber = await ctx.plugin(plugin, {})
  const deadline = Date.now() + 720000
  while (ctx.searxngRuntime.status().phase !== 'needs-setup') {
    const status = ctx.searxngRuntime.status()
    if (status.phase !== 'idle' || Date.now() > deadline) throw new Error(`Expected automatic local setup, got ${status.phase} ${status.message}`)
    await delay(100)
  }
  assert.equal(ctx.searxngRuntime.status().endpoint, '')
  console.log('First use waits for explicit preparation approval')
  ctx.searxngRuntime.prepare()
  let previous = ''
  while (true) {
    const status = ctx.searxngRuntime.status()
    const progress = `${status.phase}: ${status.message}`
    if (progress !== previous) { console.log(progress); previous = progress }
    if (status.phase === 'failed') throw new Error(`${status.message}\n${status.logs}`)
    if (status.phase === 'ready') { endpoint = status.endpoint; break }
    if (Date.now() > deadline) throw new Error('Managed setup timed out')
    await delay(500)
  }
  assert.match(endpoint, /^http:\/\/127\.0\.0\.1:\d+$/)
  const config = await fetch(`${endpoint}/config`).then(r => r.json())
  assert.ok(Array.isArray(config.engines))
  if (process.env.SEARXNG_SMOKE_SEARCH !== '0') {
    const result = await ctx.web.search({ query: 'DeepSeek Harness GitHub', maxResults: 3 })
    assert.ok(result.sources.length > 0, 'A real managed search must return sources')
    assert.ok(result.sources.length <= 3)
    console.log(`real search: ${result.sources.length} sources`)
  }
  await ctx.searxngRuntime.stop()
  assert.equal(ctx.searxngRuntime.status().phase, 'stopped')
  await assert.rejects(fetch(`${endpoint}/config`, { signal: AbortSignal.timeout(2000) }))
  ctx.searxngRuntime.restart()
  while (ctx.searxngRuntime.status().phase !== 'ready') {
    const status = ctx.searxngRuntime.status()
    if (status.phase === 'failed') throw new Error(status.message)
    if (Date.now() > deadline) throw new Error('Cached restart timed out')
    await delay(500)
  }
  endpoint = ctx.searxngRuntime.status().endpoint
  await fiber.dispose()
  await assert.rejects(fetch(`${endpoint}/config`, { signal: AbortSignal.timeout(2000) }))
  // Reuse the just-closed listener's exact port. A live TCP exchange can leave TIME_WAIT;
  // the Python listener must support an immediate remount without opening another port.
  const previousPort = Number(new URL(endpoint).port)
  fiber = await ctx.plugin(plugin, { managedPort: previousPort })
  while (ctx.searxngRuntime.status().phase !== 'ready') {
    const status = ctx.searxngRuntime.status()
    if (status.phase === 'failed' || status.phase === 'needs-setup') throw new Error('A fresh plugin mount must reuse the prepared cache: ' + status.message)
    if (Date.now() > deadline) throw new Error('Fresh cached mount timed out')
    await delay(100)
  }
  assert.ok(ctx.searxngRuntime.status().activities.some(event => event.kind === 'cache'))
  endpoint = ctx.searxngRuntime.status().endpoint
  assert.equal(Number(new URL(endpoint).port), previousPort)
  await ctx.searxngRuntime.stop()
  await assert.rejects(fetch(`${endpoint}/config`, { signal: AbortSignal.timeout(2000) }))
  ctx.searxngRuntime.restart()
  while (ctx.searxngRuntime.status().phase !== 'ready') {
    const status = ctx.searxngRuntime.status()
    if (status.phase === 'failed') throw new Error('Immediate restart on the same fixed port failed: ' + status.message)
    if (Date.now() > deadline) throw new Error('Fixed-port restart timed out')
    await delay(100)
  }
  assert.equal(ctx.searxngRuntime.status().endpoint, endpoint)
  await ctx.searxngRuntime.cleanup()
  assert.equal(ctx.searxngRuntime.status().phase, 'needs-setup')
  await assert.rejects(fetch(`${endpoint}/config`, { signal: AbortSignal.timeout(2000) }))
  ctx.searxngRuntime.restart()
  await delay(300)
  assert.equal(ctx.searxngRuntime.status().phase, 'needs-setup', 'Restart after cleanup must not download without approval')
  await fiber.dispose()
  console.log('PASS: first-use approval, clean setup, HTTP readiness, cached restart/remount, same fixed-port restart, stop, cleanup and plugin teardown')
} finally {
  await ctx.fiber.dispose()
  await rm(dir, { recursive: true, force: true })
}

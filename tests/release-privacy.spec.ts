import { expect, it } from 'vitest'
// @ts-expect-error JavaScript release tooling intentionally ships no declarations.
import { releaseIssues } from '../scripts/audit-release.mjs'

it('rejects local runtime ports, developer paths, fixtures and accidental environment files without echoing values', () => {
  expect(releaseIssues('package/lib/client.js', 'http://localhost:1')).toContain('fixed local endpoint')
  expect(releaseIssues('package/lib/client.js.map', '/Users/example/private/file')).toContain('development home path')
  expect(releaseIssues('package/docs/proxy-risk.md', 'http://localhost:1')).toContain('fixed local endpoint')
  expect(releaseIssues('package/.env', '')).toContain('non-release file')
  expect(releaseIssues('package/tests/fixture.png', '')).toContain('non-release file')
  expect(releaseIssues('package/lib/index.js', 'public-probe.invalid')).toContain('test fixture data')
  expect(releaseIssues('package/lib/index.js', 'port: configuration.port')).toEqual([])
})

it('allows the documented forwarding ports only in the managed runtime guides', () => {
  const example = '127.0.0.1:18081:127.0.0.1:18080'
  expect(releaseIssues('package/docs/managed-runtime.md', example)).toEqual([])
  expect(releaseIssues('package/docs/managed-runtime.zh.md', example)).toEqual([])
  expect(releaseIssues('package/lib/client.js', example)).toContain('fixed local endpoint')
  expect(releaseIssues('package/docs/managed-runtime.md', 'http://127.0.0.1:45678')).toContain('fixed local endpoint')
})

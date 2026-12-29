import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { auditRelease } from './audit-release.mjs'
import manifest from '../package.json' with { type: 'json' }

const directory = resolve(process.argv[2] ?? '.release-check')
const archive = resolve(directory, `${manifest.name}-${manifest.version}.tgz`)
await mkdir(directory, { recursive: true })
if ((await readdir(directory)).some(name => name.endsWith('.tgz'))) {
  throw new Error('Archive already exists. Choose a fresh destination.')
}

execFileSync(process.execPath, [process.env.npm_execpath, 'pack', '--pack-destination', directory], {
  stdio: 'inherit',
})
const count = await auditRelease(archive)
const digest = createHash('sha256').update(await readFile(archive)).digest('hex')
console.log(`Audited ${count} entries. SHA-256: ${digest}  ${archive}`)

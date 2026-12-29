/** Profile-owned SearXNG lifecycle using public DSH subprocess handles. */
import { createHash, randomBytes } from 'node:crypto'
import { request } from 'node:http'
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import lockfile from 'proper-lockfile'
import type { SubprocessRuntime, SubprocessHandle } from '@deepseek-ai/dsh-subprocess'
import { prepareRuntime, runtimeIsPrepared, runtimeSetupInfo, uvAsset, RuntimeSetupRequired, type PreparedRuntime, type RuntimeCommand, type RuntimeRecorder } from './runtime-installer.ts'
import type { RuntimeActivity, ServiceStatus } from './runtime-types.ts'
import { redactRuntimeLog } from './runtime-log.ts'

export interface ManagedOptions {
  port: number
  setupTimeoutMs: number
  startupTimeoutMs: number
  restartLimit: number
}

/** Fixed diagnostic codes, never user input or proxy configuration. */
export type ManagedLifecycleReason = 'service-start' | 'service-stop' | 'configuration-change'
  | 'operator-prepare' | 'operator-restart' | 'operator-stop' | 'external-mode'
  | 'runtime-cleanup' | 'plugin-disposed' | 'subprocess-service-disposed'
  | 'startup-failed' | 'unexpected-exit-recovery' | 'recovery-failed'

const OWNER_FILE = 'instance.json'
const CONTROL_PATH = '/__dsh_searxng_control__'
const CONTROL_HEADER = 'X-DSH-Searxng-Control'

const SERVER = `import socket, sys, json, os, hashlib, hmac, threading
sock = socket.create_server(('127.0.0.1', int(sys.argv[1])), backlog=128)
from searx.webapp import app
from waitress import serve
port = sock.getsockname()[1]
instance_id = os.environ['DSH_SEARXNG_INSTANCE_ID']
control_token = os.environ.pop('DSH_SEARXNG_CONTROL_TOKEN')
probe_token = hashlib.sha256(control_token.encode('ascii')).hexdigest()
control_path = '${CONTROL_PATH}'
def control_response(start_response, status, payload):
    body = json.dumps(payload).encode('utf-8')
    start_response(status, [('Content-Type', 'application/json'), ('Content-Length', str(len(body))), ('Cache-Control', 'no-store')])
    return [body]
def application(environ, start_response):
    path = environ.get('PATH_INFO', '')
    if not path.startswith(control_path):
        return app(environ, start_response)
    supplied = environ.get('HTTP_X_DSH_SEARXNG_CONTROL', '')
    expected = probe_token if environ.get('REQUEST_METHOD') == 'GET' else control_token
    if environ.get('REMOTE_ADDR') != '127.0.0.1' or not supplied.isascii() or not hmac.compare_digest(supplied, expected):
        return control_response(start_response, '404 Not Found', {})
    if path == control_path and environ.get('REQUEST_METHOD') == 'GET':
        return control_response(start_response, '200 OK', {'version': 1, 'instanceId': instance_id, 'port': port})
    if path == control_path + '/stop' and environ.get('REQUEST_METHOD') == 'POST':
        timer = threading.Timer(0.2, lambda: os._exit(0))
        timer.daemon = True
        timer.start()
        return control_response(start_response, '200 OK', {'stopping': True})
    return control_response(start_response, '404 Not Found', {})
owner_path = os.environ['DSH_SEARXNG_OWNER_FILE']
owner_tmp = owner_path + '.' + str(os.getpid()) + '.tmp'
with os.fdopen(os.open(owner_tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w', encoding='utf-8') as owner:
    json.dump({'version': 1, 'directoryId': os.environ['DSH_SEARXNG_DIRECTORY_ID'], 'instanceId': instance_id, 'port': port, 'token': control_token}, owner)
os.replace(owner_tmp, owner_path)
print('DSH_SEARXNG_READY ' + json.dumps({'port': port}), flush=True)
serve(application, sockets=[sock], threads=4)
`

interface RecoveredInstance {
  version: 1
  directoryId: string
  instanceId: string
  port: number
  token: string
}

async function directoryId(directory: string): Promise<string> {
  return createHash('sha256').update(await realpath(directory)).digest('hex')
}

/** Always connect directly to loopback. A recycled port must not receive a stop credential on discovery. */
function controlRequest(owner: RecoveredInstance, stop: boolean, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const req = request({
      hostname: '127.0.0.1', port: owner.port, agent: false, signal,
      method: stop ? 'POST' : 'GET', path: CONTROL_PATH + (stop ? '/stop' : ''),
      headers: { [CONTROL_HEADER]: stop ? owner.token : createHash('sha256').update(owner.token).digest('hex') },
    }, response => {
      response.on('error', reject)
      if (response.statusCode !== 200) {
        response.destroy()
        if (!stop && response.statusCode === 404) resolve(false)
        else reject(new Error('Managed SearXNG control request failed'))
        return
      }
      let body = ''
      response.setEncoding('utf8')
      response.on('data', chunk => {
        body += chunk
        if (body.length > 1024) response.destroy(new Error('Oversized managed SearXNG control response'))
      })
      response.on('end', () => {
        try {
          const data = JSON.parse(body)
          resolve(stop ? data?.stopping === true : data?.version === 1 && data.instanceId === owner.instanceId && data.port === owner.port)
        } catch { reject(new Error('Invalid managed SearXNG control response')) }
      })
    })
    req.on('error', error => {
      if (!stop && (error as NodeJS.ErrnoException).code === 'ECONNREFUSED') resolve(false)
      else reject(error)
    })
    req.end()
  })
}

/** Network-layer setup failures, matched on redacted operator-facing text; HTTP-level answers stay unclassified. */
const SETUP_NETWORK_FAILURE = /fetch failed|ETIMEDOUT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|EPIPE|ENETUNREACH|connection (?:refused|reset|closed)|timed? ?out|network/i

/** Classify one redacted setup/startup failure message for actionable card guidance; unknown causes stay unclassified. */
export function setupFailureKind(message: string): 'network' | undefined {
  return SETUP_NETWORK_FAILURE.test(message) ? 'network' : undefined
}

/** One manager owns one profile lock, subprocess range, and bounded log. */
export class ManagedRuntime {
  private state: ServiceStatus = { phase: 'idle', endpoint: '', message: '', logs: '' }
  private controller: AbortController | undefined
  private operation: Promise<void> = Promise.resolve()
  private child: SubprocessHandle | undefined
  private release: (() => Promise<void>) | undefined
  private disposed = false
  private options: ManagedOptions | undefined
  private attempts = 0
  private setupApproved = false
  private cached = false
  private readonly activities: RuntimeActivity[] = []
  private readonly secrets: string[] = []

  constructor(
    private readonly directory: string,
    private readonly subprocess: Pick<SubprocessRuntime, 'spawn'>,
    private readonly prepare = prepareRuntime,
    private readonly isPrepared = runtimeIsPrepared,
    private readonly onActivity?: (event: RuntimeActivity) => void,
  ) {}

  /** Current immutable snapshot, including recent child output. */
  status(): ServiceStatus {
    const output = this.child ? this.output(this.child) : ''
    return { ...this.state, logs: this.redact(`${this.state.logs}\n${output}`).trim().slice(-12000),
      setup: runtimeSetupInfo(this.directory, this.cached), activities: [...this.activities] }
  }

  private redact(text: string): string { return redactRuntimeLog(text, this.directory, this.secrets) }

  /** Append safe structured events across starts and stops during this DSH run. */
  readonly record: RuntimeRecorder = event => {
    const safe = { ...event, subject: this.redact(event.subject).slice(0, 200), detail: this.redact(event.detail).slice(0, 3000), time: new Date().toISOString() }
    this.activities.push(safe)
    if (this.activities.length > 100) this.activities.shift()
    this.onActivity?.(safe)
  }

  /** Serialize configuration changes, cancelling preparation or startup already in progress. */
  start(options: ManagedOptions, approveSetup = false, reason: ManagedLifecycleReason = 'service-start'): Promise<void> {
    if (approveSetup) this.setupApproved = true
    this.options = options
    this.attempts = 0
    this.controller?.abort()
    const controller = new AbortController()
    this.controller = controller
    this.operation = this.operation.catch(() => {}).then(async () => {
      await this.stopChild(reason)
      if (this.disposed || controller.signal.aborted) return
      try { await this.launch(options, controller.signal) }
      catch (error) {
        await this.stopChild('startup-failed')
        if (!controller.signal.aborted) {
          const required = error instanceof RuntimeSetupRequired
          const message = required ? '' : this.redact(error instanceof Error ? error.message : String(error))
          this.state = { ...this.state, phase: required ? 'needs-setup' : 'failed', endpoint: '', message, setupFailure: setupFailureKind(message) }
          if (!required) this.record({ kind: 'error', subject: 'SearXNG', detail: message })
        }
      }
    })
    return this.operation
  }

  /** Stop only this manager's process; the cached runtime and preferences remain. */
  stop(reason: ManagedLifecycleReason = 'service-stop'): Promise<void> {
    this.options = undefined
    this.controller?.abort()
    this.operation = this.operation.catch(() => {}).then(async () => {
      await this.stopChild(reason)
      this.state = { ...this.state, phase: 'stopped', endpoint: '', message: '' }
    })
    return this.operation
  }

  /** Delete only generated runtime contents while holding the profile ownership lock. */
  cleanup(): Promise<void> {
    this.options = undefined
    this.setupApproved = false
    this.controller?.abort()
    this.operation = this.operation.catch(() => {}).then(async () => {
      await this.stopChild('runtime-cleanup')
      this.state = { ...this.state, phase: 'stopped', endpoint: '', message: '' }
      try {
        let directoryInfo
        try { directoryInfo = await lstat(this.directory) }
        catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error }
        if (directoryInfo) {
          if (!directoryInfo.isDirectory() || directoryInfo.isSymbolicLink()) throw new Error('Refusing to clean a redirected runtime directory')
          const release = await lockfile.lock(this.directory, { realpath: false, stale: 60000, update: 10000 })
          try {
            await this.stopRecovered(new AbortController().signal)
            const entries = await readdir(this.directory)
            for (const entry of entries) {
              if (['python', 'uv-cache', 'secret', 'settings.yml', 'serve.py', OWNER_FILE].includes(entry)
                || /^runtime-[a-f0-9]{12}-\d+\.\d+\.\d+-\d+\.\d+\.\d+$/.test(entry)
                || /^instance\.json\.\d+\.tmp$/.test(entry)) {
                await rm(join(this.directory, entry), { recursive: true, force: true })
              }
            }
          } finally { await release() }
        }
        this.cached = false
        this.secrets.length = 0
        this.state = { phase: 'needs-setup', endpoint: '', message: '', logs: '' }
        this.record({ kind: 'cleanup', subject: 'SearXNG', detail: this.directory })
      } catch (error) {
        const message = this.redact(error instanceof Error ? error.message : String(error))
        this.state = { ...this.state, phase: 'failed', message }
        this.record({ kind: 'error', subject: 'SearXNG cleanup', detail: message })
      }
    })
    return this.operation
  }

  /** Cancel setup and await complete subprocess teardown before releasing ownership. */
  async dispose(reason: ManagedLifecycleReason = 'plugin-disposed'): Promise<void> {
    this.disposed = true
    await this.stop(reason)
  }

  private output(child: SubprocessHandle): string {
    return this.redact([child.collected.stdout?.readFrom(0).text, child.collected.stderr?.readFrom(0).text].filter(Boolean).join('\n')).slice(-12000)
  }

  private spawn(argv: string[], cwd: string, env: Record<string, string>, signal: AbortSignal): SubprocessHandle {
    this.record({ kind: 'command', subject: 'argv', detail: argv.map(arg => JSON.stringify(arg)).join(' ') })
    return this.subprocess.spawn({ argv, cwd, env, signal, graceMs: 3000,
      stdio: { stdin: 'ignore', stdout: { maxBytes: 16000 }, stderr: { maxBytes: 16000 } } })
  }

  private async acquireOwnership(options: ManagedOptions, signal: AbortSignal): Promise<() => Promise<void>> {
    const deadline = Date.now() + options.startupTimeoutMs
    while (true) {
      signal.throwIfAborted()
      try {
        const release = await lockfile.lock(this.directory, {
          realpath: false, stale: 60000, update: 10000,
          onCompromised: error => {
            if (this.release !== release) return
            this.release = undefined
            const message = this.redact(`SearXNG ownership lock lost: ${error.message}`)
            this.state = { ...this.state, phase: 'failed', endpoint: '', message }
            this.record({ kind: 'error', subject: 'SearXNG', detail: message })
            if (this.controller?.signal === signal) this.controller.abort()
          },
        })
        return release
      } catch (error) {
        const remaining = deadline - Date.now()
        if ((error as NodeJS.ErrnoException).code !== 'ELOCKED' || remaining <= 0) throw error
        await delay(Math.min(250, remaining), undefined, { signal })
      }
    }
  }

  /** Caller holds the profile lock. Never kill by PID or by port alone. */
  private async stopRecovered(signal: AbortSignal): Promise<void> {
    const path = join(this.directory, OWNER_FILE)
    const file = await lstat(path).catch(error => {
      if (error.code !== 'ENOENT') throw error
    })
    if (!file) return
    const invalid = new Error('Invalid managed SearXNG instance record')
    if (!file.isFile() || file.size > 1024) throw invalid
    let owner: RecoveredInstance
    try { owner = JSON.parse(await readFile(path, 'utf8')) }
    catch { throw invalid }
    if (owner?.version !== 1 || typeof owner.instanceId !== 'string' || !/^[a-f0-9]{32}$/.test(owner.instanceId)
      || typeof owner.directoryId !== 'string' || !/^[a-f0-9]{64}$/.test(owner.directoryId)
      || !Number.isInteger(owner.port) || owner.port < 1 || owner.port > 65535
      || typeof owner.token !== 'string' || !/^[a-f0-9]{64}$/.test(owner.token)) throw invalid
    // A copied profile has its own lock but no authority over the original server.
    if (owner.directoryId !== await directoryId(this.directory)) return
    this.secrets.push(owner.token)
    const timeout = AbortSignal.any([signal, AbortSignal.timeout(5000)])
    if (await controlRequest(owner, false, timeout)) {
      if (!await controlRequest(owner, true, timeout)) throw new Error('Previous SearXNG instance refused to stop')
      do { await delay(150, undefined, { signal: timeout }) } while (await controlRequest(owner, false, timeout))
    }
    signal.throwIfAborted()
    await rm(path, { force: true })
  }

  private async launch(options: ManagedOptions, signal: AbortSignal): Promise<void> {
    uvAsset(process.platform, process.arch)
    this.cached = await this.isPrepared(this.directory)
    signal.throwIfAborted()
    if (!this.cached && !this.setupApproved) {
      this.state = { phase: 'needs-setup', endpoint: '', message: '', logs: '' }
      return
    }
    const instanceId = randomBytes(16).toString('hex')
    this.state = { phase: 'preparing', endpoint: '', instanceId, message: '', logs: '' }
    this.secrets.length = 0
    await mkdir(this.directory, { recursive: true, mode: 0o700 })
    if (!(await lstat(this.directory)).isDirectory()) throw new Error('Refusing a redirected runtime directory')
    this.release = await this.acquireOwnership(options, signal)
    signal.throwIfAborted()
    await this.stopRecovered(signal)
    const setupSignal = AbortSignal.any([signal, AbortSignal.timeout(options.setupTimeoutMs)])
    const command: RuntimeCommand = async (argv, cwd, env, commandSignal) => {
      const child = this.spawn(argv, cwd, env, commandSignal)
      this.child = child
      try {
        const result = await child.done
        this.state.logs = `${this.state.logs}\n${this.output(child)}`.slice(-12000)
        commandSignal.throwIfAborted()
        if (result.exitCode !== 0) throw new Error(`Runtime setup failed (${result.exitCode}): ${this.output(child)}`)
      } finally {
        child.terminate()
        await child.waitForExit()
        if (this.child === child) this.child = undefined
      }
    }
    const runtime: PreparedRuntime = await this.prepare(this.directory, command, setupSignal, message => { this.state.message = message }, this.record, this.setupApproved)
    this.cached = true
    signal.throwIfAborted()
    const secretPath = join(this.directory, 'secret')
    let secret: string
    try { secret = await readFile(secretPath, 'utf8') }
    catch { secret = randomBytes(32).toString('hex'); await writeFile(secretPath, secret, { mode: 0o600 }) }
    this.secrets.push(secret.trim())
    const settings = join(this.directory, 'settings.yml')
    await writeFile(settings, `use_default_settings: true\nserver:\n  secret_key: ${JSON.stringify(secret)}\n  bind_address: 127.0.0.1\n  limiter: false\nsearch:\n  formats: [html, json]\n`, { mode: 0o600 })
    const script = join(this.directory, 'serve.py')
    await writeFile(script, SERVER)
    this.record({ kind: 'configure', subject: 'SearXNG', detail: `${settings}\n${script}\n127.0.0.1 / JSON` })
    this.state = { ...this.state, phase: 'starting', message: '' }
    const directory = await directoryId(this.directory)
    signal.throwIfAborted()
    const token = randomBytes(32).toString('hex')
    this.secrets.push(token)
    const child = this.spawn([runtime.python, '-u', script, String(options.port)], runtime.source,
      { SEARXNG_SETTINGS_PATH: settings, PYTHONPATH: runtime.source, PYTHONUNBUFFERED: '1',
        DSH_SEARXNG_INSTANCE_ID: instanceId, DSH_SEARXNG_CONTROL_TOKEN: token,
        DSH_SEARXNG_DIRECTORY_ID: directory, DSH_SEARXNG_OWNER_FILE: join(this.directory, OWNER_FILE) }, signal)
    this.child = child
    let exited = false
    let failure = ''
    const onExit = (reason: string) => {
      exited = true
      failure = reason
      if (this.child === child && this.state.phase === 'ready' && !signal.aborted && !this.disposed) {
        const recover = !!this.options && this.attempts < this.options.restartLimit
        this.record({ kind: 'error', subject: 'SearXNG', detail: `${failure}\nautomaticRestart=${recover}` })
        this.state = { ...this.state, phase: 'failed', endpoint: '', message: failure }
        if (this.options && this.attempts++ < this.options.restartLimit) this.restartAfterExit(this.options)
      }
    }
    void child.done.then(result => { onExit(`SearXNG exited: exitCode=${result.exitCode ?? 'none'}; signal=${result.signal ?? 'none'}\n${this.output(child)}`) }, error => { onExit(this.redact(String(error))) })
    const startupSignal = AbortSignal.any([signal, AbortSignal.timeout(options.startupTimeoutMs)])
    while (true) {
      startupSignal.throwIfAborted()
      if (exited) throw new Error(failure)
      const line = child.collected.stdout?.readFrom(0).text.match(/DSH_SEARXNG_READY (\{[^\n]+\})/)
      if (line) {
        const port = JSON.parse(line[1]!).port
        if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid managed SearXNG port')
        const endpoint = `http://127.0.0.1:${port}`
        try {
          const health = await fetch(`${endpoint}/config`, { redirect: 'error', signal: AbortSignal.any([startupSignal, AbortSignal.timeout(1500)]) })
          const config: unknown = await health.json()
          startupSignal.throwIfAborted()
          if (!exited && health.ok && typeof config === 'object' && config !== null && Array.isArray(Reflect.get(config, 'engines'))) {
            this.state = { ...this.state, phase: 'ready', endpoint, message: '' }
            this.record({ kind: 'ready', subject: 'SearXNG', detail: `${endpoint}/config / HTTP ${health.status}` })
            return
          }
        } catch { startupSignal.throwIfAborted() }
      }
      await delay(250, undefined, { signal: startupSignal })
    }
  }

  private restartAfterExit(options: ManagedOptions): void {
    this.operation = this.operation.catch(() => {}).then(async () => {
      await this.stopChild('unexpected-exit-recovery')
      if (this.disposed || this.options !== options) return
      this.controller = new AbortController()
      try { await this.launch(options, this.controller.signal) }
      catch (error) {
        await this.stopChild('recovery-failed')
        const required = error instanceof RuntimeSetupRequired
        const message = required ? '' : this.redact(String(error))
        this.state = { ...this.state, phase: required ? 'needs-setup' : 'failed', endpoint: '', message, setupFailure: setupFailureKind(message) }
        if (!required) this.record({ kind: 'error', subject: 'SearXNG recovery', detail: this.state.message })
      }
    })
  }

  private async stopChild(reason: ManagedLifecycleReason): Promise<void> {
    const child = this.child
    this.child = undefined
    if (child) {
      this.state.logs = `${this.state.logs}\n${this.output(child)}`.slice(-12000)
      child.terminate(); await child.waitForExit()
      this.record({ kind: 'stop', subject: 'SearXNG', detail: reason })
      if (this.release) await rm(join(this.directory, OWNER_FILE), { force: true }).catch(() => {})
    }
    const release = this.release
    this.release = undefined
    await release?.()
  }
}

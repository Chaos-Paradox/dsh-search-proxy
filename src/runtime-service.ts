/** Authenticated card controls and profile-scoped managed service selection. */
import { join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-app-boot'
import type {} from '@deepseek-ai/dsh-subprocess'
import type { SubprocessRuntime } from '@deepseek-ai/dsh-subprocess'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { ManagedRuntime } from './managed-runtime.ts'
import type { ManagedOptions } from './managed-runtime.ts'
import type { PrecheckReport, RouteRestoreResult, RoutingStatus, RuntimeActivity, SearchTestReport, ServiceMode, ServiceStatus } from './runtime-types.ts'
import { readRoutingStatus } from './routing-status.ts'
import { restorePluginRoutes, routeRestoreStatus } from './route-restoration.ts'
import type { SearxngSearchProvider } from './provider.ts'
import type { SearxngSearchProviderOptions } from './provider.ts'
import { InstanceAuthStore } from './instance-auth.ts'
import type { InstanceAuthHeader, InstanceAuthStatus, InstanceAuthTarget } from './auth-types.ts'
import { launchEnvironmentOf } from '@deepseek-ai/dsh-launch-environment'
import { ProcessProxy } from './process-proxy.ts'
import { RuntimeJournal } from './runtime-journal.ts'
import { ProxyPreferenceStore } from './proxy-preferences.ts'
import type { ProxyApproval, ProxyConfiguration, ProxyStatus } from './proxy-types.ts'

export interface ServiceOptions extends ManagedOptions { mode: ServiceMode; externalURL: string; fallback?: RoutingStatus['fallback'] }

/** Fixed first-use download endpoints, in setup order; any HTTP answer below 500 proves reachability. */
const PRECHECK_TARGETS = [
  { name: 'GitHub (uv / Python)', url: 'https://github.com/' },
  { name: 'codeload.github.com (SearXNG source)', url: 'https://codeload.github.com/' },
  { name: 'PyPI (package index)', url: 'https://pypi.org/simple/' },
  { name: 'files.pythonhosted.org (package files)', url: 'https://files.pythonhosted.org/' },
] as const

declare module '@deepseek-ai/cordis' {
  interface Context { searxngRuntime: SearxngRuntimeService }
}

/** Root context across Cordis 4.0.5 (`.root` property) and 4.1+/4.3 (`Context.root` global symbol; `ctx.root` throws). */
export function rootContextOf(ctx: Context): Context {
  const modern = (ctx as unknown as Record<symbol, Context | undefined>)[Symbol.for('cordis.root')]
  return modern ?? (ctx as unknown as { root: Context }).root
}

/** Controls are operator RPCs, never model tools. External services are never stopped. */
export class SearxngRuntimeService extends TypertRemoteService {
  private manager: ManagedRuntime | undefined
  private key = ''
  private startRevision = 0
  private local = false
  private error = ''
  private disposed = false
  private subprocess: SubprocessRuntime | undefined
  private readonly auth: InstanceAuthStore
  private report: SearchTestReport | undefined
  private readonly tests: RuntimeActivity[] = []
  private readonly proxy: ProcessProxy
  private readonly journal: RuntimeJournal | undefined
  private readonly routeEnvironment = { searchProvider: process.env.DSH_WEB_SEARCH_PROVIDER, fetchProvider: process.env.DSH_WEB_FETCH_PROVIDER }

  constructor(ctx: Context, private readonly options: () => ServiceOptions, private readonly provider: SearxngSearchProvider) {
    super(ctx, 'searxngRuntime')
    const profile = ctx.get('profileContext')
    this.journal = profile ? new RuntimeJournal(join(profile.dir, 'searxng')) : undefined
    this.proxy = new ProcessProxy(launchEnvironmentOf(ctx), undefined, new ProxyPreferenceStore(ctx))
    ctx.effect(() => () => this.proxy.dispose(), 'SearXNG session proxy restoration')
    ctx.inject(['credentials'], () => { void this.proxy.restore().catch(() => {}) })
    this.auth = new InstanceAuthStore(ctx, () => this.options().externalURL)
    ctx.effect(() => async () => {
      this.disposed = true
      try { await this.manager?.dispose() }
      finally { await this.journal?.flush() }
    }, 'SearXNG owned process and runtime log flush')
    // Bundle rows mount concurrently. Wait for the public service to become
    // active, and dispose its consumer before a replacement process service.
    ctx.inject(['subprocess'], ctx => {
      this.subprocess = ctx.subprocess
      this.key = ''
      this.sync()
      ctx.effect(() => async () => {
        const manager = this.manager
        this.manager = undefined
        this.subprocess = undefined
        this.key = ''
        await manager?.dispose('subprocess-service-disposed')
      }, 'SearXNG subprocess dependency')
    })
  }

  /** Reconcile only service settings; engine/language writes do not restart the process. */
  sync(force = false): void {
    if (this.disposed) return
    const options = this.options()
    const local = options.mode === 'local' || options.mode === 'auto' && !options.externalURL.trim()
    const key = JSON.stringify({ local, port: options.port, setupTimeoutMs: options.setupTimeoutMs,
      startupTimeoutMs: options.startupTimeoutMs, restartLimit: options.restartLimit })
    if (!force && key === this.key) return
    const revision = ++this.startRevision
    this.key = key
    this.local = local
    this.error = ''
    if (!local) { void this.manager?.stop('external-mode'); return }
    if (!this.manager) {
      const profile = this.ctx.get('profileContext')
      if (!profile) {
        this.error = 'Local management requires a DSH profile; configure an external instance instead'
        return
      }
      if (!this.subprocess) return
      this.manager = new ManagedRuntime(join(profile.dir, 'searxng'), this.subprocess, undefined, undefined,
        event => this.journal?.record(event))
    }
    const manager = this.manager
    void this.proxy.restore().then(() => {
      if (!this.disposed && this.manager === manager && this.startRevision === revision) return manager.start(options, false, force ? 'operator-restart' : 'configuration-change')
    }).catch(() => {
      if (this.manager === manager && this.startRevision === revision) this.error = 'Could not start the managed SearXNG service'
    })
  }

  /** Only a ready owned service may supply a managed endpoint. */
  endpoint(): string {
    if (!this.local) return this.options().externalURL
    const status = this.manager?.status()
    return status?.phase === 'ready' ? status.endpoint : ''
  }

  /** Backend-only resolution; owned local processes never receive external credentials. */
  async resolveAuth(options: SearxngSearchProviderOptions): Promise<InstanceAuthHeader> {
    if (this.local) throw new Error('Managed local SearXNG does not use instance authentication')
    return this.auth.resolve({ baseURL: options.baseURL, headerName: options.authHeaderName ?? '' })
  }

  @Remote
  async authDescribe(target: InstanceAuthTarget): Promise<InstanceAuthStatus> {
    try { return await this.auth.describe(target) }
    catch { throw new Error('Could not read instance authentication status; check the endpoint, header name and credential service') }
  }

  @Remote
  async authSet(target: InstanceAuthTarget, value: string): Promise<InstanceAuthStatus> {
    try { return await this.auth.set(target, value) }
    catch { throw new Error('Could not save the instance credential; check the endpoint, header name, single-line value and credential service') }
  }

  @Remote
  async authClear(target: InstanceAuthTarget): Promise<InstanceAuthStatus> {
    try { return await this.auth.clear(target) }
    catch { throw new Error('Could not remove the instance credential') }
  }

  @Remote
  proxyStatus(): Promise<ProxyStatus> { return this.proxy.status() }

  @Remote
  proxyDescribe(): Promise<ProxyStatus> { return this.proxy.describe() }

  @Remote
  proxyBegin(): Promise<ProxyApproval> { return this.proxy.begin() }

  @Remote
  proxyConfirm(token: string, step: 'notice' | 'statement', revision: string, accepted: boolean): Promise<ProxyApproval> {
    return this.proxy.confirm(token, step, revision, accepted)
  }

  @Remote
  proxyApply(token: string, configuration: ProxyConfiguration): Promise<ProxyStatus> {
    return this.proxyChange('apply', () => this.proxy.apply(token, configuration))
  }

  @Remote
  proxyRemove(): Promise<ProxyStatus> { return this.proxyChange('off', () => this.proxy.remove()) }

  @Remote
  proxyResume(): Promise<ProxyStatus> { return this.proxyChange('resume', () => this.proxy.resume()) }

  @Remote
  proxyForget(): Promise<ProxyStatus> { return this.proxyChange('forget', () => this.proxy.forget()) }

  private async proxyChange(action: string, run: () => Promise<ProxyStatus>): Promise<ProxyStatus> {
    try {
      const status = await run()
      this.record({ kind: 'configure', subject: 'DSH process proxy', detail: `${action}; state=${status.state}` })
      return status
    } catch (error) {
      this.record({ kind: 'error', subject: 'DSH process proxy', detail: `${action} failed` })
      throw error
    }
  }

  private record(event: Omit<RuntimeActivity, 'time'>): void {
    if (this.disposed) return
    this.journal?.record({ ...event, time: new Date().toISOString() })
  }

  /** Probe the fixed first-use download endpoints through the current proxy state; no configuration or credentials are sent. */
  @Remote
  async precheck(signal: AbortSignal): Promise<PrecheckReport> {
    const targets = await Promise.all(PRECHECK_TARGETS.map(async target => {
      const started = Date.now()
      try {
        const response = await fetch(target.url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]) })
        await response.arrayBuffer().catch(() => new ArrayBuffer(0))
        return { ...target, ok: response.status < 500, detail: `HTTP ${response.status}`, elapsedMs: Date.now() - started }
      } catch (error) {
        const detail = (error instanceof Error ? `${error.name}: ${error.message}` : String(error)).slice(0, 120)
        return { ...target, ok: false, detail, elapsedMs: Date.now() - started }
      }
    }))
    this.record({ kind: 'test', subject: 'Download network',
      detail: targets.map(target => `${target.name}: ${target.ok ? 'reachable' : 'unreachable'}`).join('\n') })
    return { time: new Date().toISOString(), targets }
  }

  /** Return setup, readiness and bounded diagnostic output to the operator card. */
  @Remote
  status(): ServiceStatus {
    const routing = this.routing()
    const routes = { routing, routeRestore: routeRestoreStatus(this.ctx, routing) }
    const status: ServiceStatus = !this.local ? { phase: 'external', endpoint: this.options().externalURL, message: '', logs: '' }
      : this.error ? { phase: 'failed', endpoint: '', message: this.error, logs: '' }
      : this.manager?.status() ?? { phase: 'idle', endpoint: '', message: 'Waiting for the DSH subprocess service', logs: '' }
    return { ...status, mode: this.options().mode, ...routes,
      activities: this.journal?.activities() ?? [...status.activities ?? [], ...this.tests].sort((a, b) => a.time.localeCompare(b.time)).slice(-100),
      ...this.journal ? { logStorage: this.journal.storage() } : {}, ...this.report ? { testReport: this.report } : {} }
  }

  @Remote
  async clearLogs(): Promise<ServiceStatus> {
    if (!this.journal) throw new Error('Saved runtime records require a DSH profile')
    await this.journal.clear()
    return this.status()
  }

  private routing(): RoutingStatus {
    return readRoutingStatus(this.ctx, this.routeEnvironment, this.options().fallback)
  }

  @Remote
  restoreRoutes(expectedRevision: string): Promise<RouteRestoreResult> {
    return restorePluginRoutes(this.ctx, expectedRevision, () => {
      // alpha.2 may normally remount this plugin when its non-volatile Web
      // config changes. Read the replacement service after reconciliation.
      const live = rootContextOf(this.ctx).get('searxngRuntime')
      return live && live !== this ? live.status().routing ?? this.routing() : this.routing()
    })
  }

  /** Operator approval applies to this version's initial preparation during this run. */
  @Remote
  prepare(): ServiceStatus {
    if (!this.local || !this.manager) throw new Error('Local preparation is unavailable; save local mode and wait for the process service')
    ++this.startRevision
    this.error = ''
    void this.manager.start(this.options(), true, 'operator-prepare')
    return this.status()
  }

  /** Retry failed setup or restart this plugin's local service, preserving configuration. */
  @Remote
  restart(): ServiceStatus {
    this.sync(true)
    return this.status()
  }

  /** Stop this plugin's local process; external instances are unaffected. */
  @Remote
  async stop(): Promise<ServiceStatus> {
    ++this.startRevision
    if (this.local) await this.manager?.stop('operator-stop')
    return this.status()
  }

  /** Remove generated local runtime files; normal settings and credential records are separate. */
  @Remote
  async cleanup(): Promise<ServiceStatus> {
    if (!this.local || !this.manager) throw new Error('Only the managed local runtime can be cleaned')
    ++this.startRevision
    this.error = ''
    await this.manager.cleanup()
    return this.status()
  }

  /** Structured result of one direct SearXNG search, never the paid fallback. */
  @Remote
  async testReport(signal: AbortSignal): Promise<SearchTestReport> {
    const instanceId = this.status().instanceId
    const report: SearchTestReport = { ...await this.provider.testReport(signal), ...instanceId ? { instanceId } : {} }
    this.report = report
    this.tests.push({ time: report.time, kind: 'test', subject: report.query,
      detail: `HTTP ${report.httpStatus ?? '-'} / ${report.responseFormat} / ${report.sourceCount} / ${report.elapsedMs} ms${report.message ? ` / ${report.message}` : ''}` })
    if (this.tests.length > 100) this.tests.shift()
    this.record({ kind: 'test', subject: 'SearXNG test',
      detail: `outcome=${report.outcome}; HTTP ${report.httpStatus ?? '-'}; sources=${report.sourceCount}; ${report.elapsedMs} ms` })
    return report
  }

  /** Test the selected SearXNG endpoint without invoking official fallback. */
  @Remote
  async test(signal: AbortSignal): Promise<number> {
    const result = await this.provider.search({ query: 'SearXNG', maxResults: 3 }, signal)
    return result.sources.length
  }
}

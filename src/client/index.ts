/**
 * The SearXNG search provider's settings page, browser half: the instance
 * endpoint, the engine restriction, and the result language over the
 * `web-search-searxng` namespace the provider registers. The page registers
 * into the Plugins page's `plugins.item` slot while the Host serves that
 * namespace, so a deployment without the provider shows no trace of it.
 */

// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
// Type-only: the ctx.configForms Context merge. Cross-plugin collaboration
// goes through the service, never a value import (client bundle purity gate).
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
// Type-only: the Plugins page's SlotMap merge (the 'plugins.item' entry).
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-connection/client'
import type { ConnectionHandle } from '@deepseek-ai/dsh-client-connection/client'
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import { SearxngSearchCard } from './SearxngSearchCard.tsx'
import { SEARXNG_SEARCH_NS, SearxngSearchCardController } from './searxng-search-card-controller.ts'
import { en, zh, type SearxngSearchSettingsLocaleKey } from './locales.ts'
import { parsePrecheckReport, parseRouteRestoreResult, parseSearchTestReport, parseServiceStatus } from '../runtime-types.ts'
import type { ServiceMethod } from '../runtime-types.ts'
import { parseInstanceAuthStatus } from '../auth-types.ts'
import type { InstanceAuthTarget } from '../auth-types.ts'
import { parseProxyResponse } from '../proxy-types.ts'
import type { ProxyMethod } from '../proxy-types.ts'

export type { SearxngSearchCardProps } from './SearxngSearchCard.tsx'
export type { SearxngSearchCardFace, SearxngSearchCardState, SearxngSearchSettings } from './searxng-search-card-controller.ts'
export type { SearxngSearchSettingsLocaleKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** SearXNG search settings page copy. */
    'settings.webSearchSearxng': SearxngSearchSettingsLocaleKey
  }
}

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.webSearchSearxng'

/** Required services (cordis fiber inject). */
export const inject = ['slots', 'locale', 'configForms', 'connection']

/** Installed bundle package name used as the `plugins.bundle.config` cell key. */
const BUNDLE_PACKAGE_NAME = 'dsh-search-proxy'

export interface PluginCardSlotOptions {
  readonly name: string
  readonly id?: string
  readonly key?: string
  readonly order?: number
  readonly label: () => string
  readonly locale: string
  readonly inject: () => Record<string, unknown>
}

/**
 * DSH 0.4 documents `plugins.item` for official items and directs bundle settings
 * to `plugins.bundle.config` (keyed by package name). Both slots are declared in
 * the same `main` children table, so probing inside the `plugins.item` inject
 * callback is race-free. Older hosts keep the original `plugins.item` entry.
 */
export function cardSlotOptions(bundleConfigDeclared: boolean, label: () => string, inject: () => Record<string, unknown>): PluginCardSlotOptions {
  return bundleConfigDeclared
    ? { name: 'plugins.bundle.config', key: BUNDLE_PACKAGE_NAME, label, locale: NS, inject }
    : { name: 'plugins.item', id: 'web-search-searxng', order: 41, label, locale: NS, inject }
}

/**
 * Mount the SearXNG search settings page while the Host serves its namespace.
 * @param ctx - the browser plugin context.
 */
export function apply(ctx: ClientContext): void {
  const connection = ctx.get('connection') as ConnectionHandle
  const t = ctx.locale.bind(NS)
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'ui-settings-web-search-searxng: dictionaries')
  const authCall = async (method: 'authDescribe' | 'authSet' | 'authClear', target: InstanceAuthTarget, value?: string) => {
    const result = await connection.rpc.call('/api', `searxngRuntime/${method}`, {
      args: { target, ...value === undefined ? {} : { value } },
    })
    if (!result.ok) throw new Error('Instance authentication settings could not be updated')
    return parseInstanceAuthStatus(result.value)
  }
  const card = new SearxngSearchCardController(ctx.configForms.get(SEARXNG_SEARCH_NS), {
    describe: target => authCall('authDescribe', target),
    set: (target, value) => authCall('authSet', target, value),
    clear: target => authCall('authClear', target),
  })
  ctx.effect(() => () => { card.dispose() }, 'ui-settings-web-search-searxng: form subscription')
  const cardInject = () => ({
    ...card.inject(),
    async restoreRoutesCall(expectedRevision: string, signal: AbortSignal) {
      const result = await connection.rpc.call('/api', 'searxngRuntime/restoreRoutes', { args: { expectedRevision } }, signal)
      if (!result.ok) throw new Error('Route restoration could not be confirmed')
      return parseRouteRestoreResult(result.value)
    },
    async proxyCall(method: ProxyMethod, args: Record<string, unknown>) {
      const result = await connection.rpc.call('/api', `searxngRuntime/${method}`, { args })
      if (!result.ok) throw new Error('Proxy operation failed')
      return parseProxyResponse(result.value)
    },
    async serviceCall(method: ServiceMethod, signal: AbortSignal) {
      const result = await connection.rpc.call('/api', `searxngRuntime/${method}`, { args: {} }, signal)
      if (!result.ok) throw new Error(result.error.message)
      if (method === 'test') {
        if (!Number.isInteger(result.value) || typeof result.value !== 'number' || result.value < 0) throw new Error('Invalid search test response')
        return result.value
      }
      if (method === 'testReport') return parseSearchTestReport(result.value)
      if (method === 'precheck') return parsePrecheckReport(result.value)
      return parseServiceStatus(result.value)
    },
  })
  const slotService = ctx.slots as unknown as { register(options: PluginCardSlotOptions, component: unknown): () => void }
  const lookupSlot = ctx.slots.spec as unknown as (key: string) => unknown
  const registerPage = () => ctx.slots.inject('plugins.item', () => slotService.register(
    cardSlotOptions(lookupSlot.call(ctx.slots, 'plugins.bundle.config') !== undefined, () => t('title'), cardInject),
    SearxngSearchCard,
  ))
  ctx.effect(() => ctx.configForms.whileServed([SEARXNG_SEARCH_NS], registerPage), 'ui-settings-web-search-searxng: page')
}

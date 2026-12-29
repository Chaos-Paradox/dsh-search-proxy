import { describe, expect, it, vi } from 'vitest'
import { apply, cardSlotOptions, NS } from '../src/client/index.ts'
import { stubConfigForm } from './helpers.ts'

describe('client plugin card slot selection', () => {
  const label = () => 'DSH Search & Proxy'
  const inject = () => ({ hooks: {} })

  it('uses plugins.item with the historical id on hosts without plugins.bundle.config', () => {
    const options = cardSlotOptions(false, label, inject)
    expect(options).toMatchObject({ name: 'plugins.item', id: 'web-search-searxng', order: 41, locale: NS })
    expect(options.key).toBeUndefined()
  })

  it('uses keyed plugins.bundle.config for the installed bundle on hosts providing it', () => {
    const options = cardSlotOptions(true, label, inject)
    expect(options).toMatchObject({ name: 'plugins.bundle.config', key: 'dsh-search-proxy', locale: NS })
    expect(options.id).toBeUndefined()
    expect(options.label()).toBe('DSH Search & Proxy')
  })

  it('registers through the declared slot once the host namespace is served and disposes cleanly', () => {
    for (const hasBundleSlot of [false, true]) {
      const seenThis: unknown[] = []
      const register = vi.fn(function (this: unknown, _options: { name: string; key?: string; id?: string }, _component: unknown) {
        seenThis.push(this)
        return vi.fn()
      })
      const slotsMock = {
        inject: vi.fn((_slot: string, run: () => unknown) => run()),
        register,
        spec: (name: string) => name === 'plugins.bundle.config' && hasBundleSlot ? { kind: 'keyed' } : undefined,
      }
      const injected = slotsMock.inject
      const whileServed = vi.fn((_names: string[], run: () => unknown) => run())
      const effect = vi.fn((run: () => unknown) => run())
      const form = stubConfigForm()
      const ctx = {
        get: () => ({ rpc: { call: vi.fn() } }),
        locale: { bind: () => (key: string) => key, register: () => () => {} },
        effect,
        configForms: { get: () => form.scope, whileServed },
        slots: slotsMock,
      }
      apply(ctx as never)
      expect(seenThis).toEqual([slotsMock])
      expect(injected).toHaveBeenCalledWith('plugins.item', expect.any(Function))
      expect(register).toHaveBeenCalledTimes(1)
      const options = register.mock.calls[0]?.[0]
      expect(options?.name).toBe(hasBundleSlot ? 'plugins.bundle.config' : 'plugins.item')
      if (hasBundleSlot) expect(options?.key).toBe('dsh-search-proxy')
      else expect(options?.id).toBe('web-search-searxng')
    }
  })
})

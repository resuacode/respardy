import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryBus } from './testUtils'
import { createTransport } from './transport'

describe('canal en memoria', () => {
  it('entrega a los demás y no al emisor', () => {
    const bus = createMemoryBus()
    const a = bus.transport()
    const b = bus.transport()
    const deA = vi.fn()
    const deB = vi.fn()
    a.subscribe(deA)
    b.subscribe(deB)
    a.post({ t: 'hello', id: 'a' })
    expect(deB).toHaveBeenCalledWith({ t: 'hello', id: 'a' })
    expect(deA).not.toHaveBeenCalled()
  })

  it('tras cerrar deja de recibir', () => {
    const bus = createMemoryBus()
    const a = bus.transport()
    const b = bus.transport()
    const deB = vi.fn()
    b.subscribe(deB)
    b.close()
    a.post({ x: 1 })
    expect(deB).not.toHaveBeenCalled()
  })
})

describe('createTransport', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('devuelve null si el navegador no tiene BroadcastChannel', () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    expect(createTransport()).toBeNull()
  })

  it('usa BroadcastChannel con el nombre del canal y lo cierra', () => {
    const instances: {
      name: string
      closed: boolean
      posted: unknown[]
      onmessage: ((e: { data: unknown }) => void) | null
    }[] = []
    class Fake {
      name: string
      closed = false
      posted: unknown[] = []
      onmessage: ((e: { data: unknown }) => void) | null = null
      constructor(name: string) {
        this.name = name
        instances.push(this)
      }
      postMessage(d: unknown) {
        this.posted.push(d)
      }
      close() {
        this.closed = true
      }
    }
    vi.stubGlobal('BroadcastChannel', Fake)
    const t = createTransport()!
    const got = vi.fn()
    const off = t.subscribe(got)
    t.post({ a: 1 })
    expect(instances[0].name).toBe('respardy:sync:v1')
    expect(instances[0].posted).toEqual([{ a: 1 }])
    instances[0].onmessage?.({ data: 'hola' })
    expect(got).toHaveBeenCalledWith('hola')
    off()
    instances[0].onmessage?.({ data: 'otra' })
    expect(got).toHaveBeenCalledTimes(1)
    t.close()
    expect(instances[0].closed).toBe(true)
  })
})

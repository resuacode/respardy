import type { Transport } from './transport'

/** Canal en memoria: cada transporte recibe lo que publican los demás (como `BroadcastChannel`), de forma síncrona. */
export function createMemoryBus() {
  const members = new Set<{ listeners: Set<(data: unknown) => void> }>()
  return {
    transport(): Transport {
      const me = { listeners: new Set<(data: unknown) => void>() }
      members.add(me)
      return {
        post(data) {
          for (const other of members) {
            if (other === me) continue
            // Copia estructurada, como hace el canal real
            const copy = JSON.parse(JSON.stringify(data)) as unknown
            for (const fn of [...other.listeners]) fn(copy)
          }
        },
        subscribe(fn) {
          me.listeners.add(fn)
          return () => void me.listeners.delete(fn)
        },
        close() {
          me.listeners.clear()
          members.delete(me)
        },
      }
    },
  }
}

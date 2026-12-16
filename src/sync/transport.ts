import { CHANNEL_NAME } from './protocol'

/** Canal de mensajes entre ventanas del mismo origen. */
export interface Transport {
  post(data: unknown): void
  subscribe(fn: (data: unknown) => void): () => void
  close(): void
}

/** Transporte real sobre `BroadcastChannel`; `null` si el navegador no lo ofrece. */
export function createTransport(): Transport | null {
  if (typeof BroadcastChannel === 'undefined') return null
  const channel = new BroadcastChannel(CHANNEL_NAME)
  const listeners = new Set<(data: unknown) => void>()
  channel.onmessage = (e: MessageEvent) => {
    for (const fn of [...listeners]) fn(e.data)
  }
  return {
    post: (data) => channel.postMessage(data),
    subscribe(fn) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    close() {
      listeners.clear()
      channel.close()
    },
  }
}

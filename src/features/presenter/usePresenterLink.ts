import { useEffect, useState, useSyncExternalStore } from 'react'
import { createPresenterLink } from '../../sync/presenterLink'
import type { Transport } from '../../sync/transport'
import { createTransport } from '../../sync/transport'

/** Conecta la ventana del presentador con la pantalla de juego (se desconecta al desmontar). */
export function usePresenterLink(connect: () => Transport | null = createTransport) {
  const [link] = useState(() => createPresenterLink({ connect }))
  useEffect(() => {
    link.start()
    return () => link.stop()
  }, [link])
  const view = useSyncExternalStore(link.subscribe, link.getView)
  return { view, send: link.send }
}

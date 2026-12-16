import { useEffect, useRef } from 'react'
import { createLeader } from '../../sync/leader'
import { createTransport, type Transport } from '../../sync/transport'

/** Hace de pantalla de juego (líder) mientras el componente está montado. */
export function useLeader(connect: () => Transport | null = createTransport) {
  const connectRef = useRef(connect)
  useEffect(() => {
    connectRef.current = connect
  })
  useEffect(() => {
    const transport = connectRef.current()
    if (!transport) return
    const leader = createLeader({ transport })
    leader.activate()
    return () => leader.stop()
  }, [])
}

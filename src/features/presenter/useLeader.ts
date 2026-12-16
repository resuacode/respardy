import { useEffect, useRef, useState } from 'react'
import { createLeader, type Leader, type LeaderRole } from '../../sync/leader'
import { createTransport, type Transport } from '../../sync/transport'

/** Hace de pantalla de juego (líder o pasiva) mientras el componente está montado. */
export function useLeader(connect: () => Transport | null = createTransport) {
  const connectRef = useRef(connect)
  const leaderRef = useRef<Leader | null>(null)
  const [role, setRole] = useState<LeaderRole>('idle')
  useEffect(() => {
    connectRef.current = connect
  })
  useEffect(() => {
    const transport = connectRef.current()
    if (!transport) return
    const leader = createLeader({ transport })
    leaderRef.current = leader
    const off = leader.onRole(setRole)
    leader.start()
    return () => {
      off()
      leader.stop()
      leaderRef.current = null
    }
  }, [])
  return { role, takeover: () => leaderRef.current?.takeover() }
}

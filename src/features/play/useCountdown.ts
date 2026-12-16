import { useEffect, useState } from 'react'

/** Cuenta atrás en segundos; se reinicia cuando cambia `resetKey`. No resuelve nada por sí sola. */
export function useCountdown(seconds: number, resetKey: string): number {
  const [state, setState] = useState({ key: resetKey, left: seconds })
  // Reinicio durante el render al cambiar de casilla, para no mostrar un valor viejo
  if (state.key !== resetKey) setState({ key: resetKey, left: seconds })

  useEffect(() => {
    const id = setInterval(() => {
      setState((s) => (s.left > 0 ? { ...s, left: s.left - 1 } : s))
    }, 1000)
    return () => clearInterval(id)
  }, [resetKey])

  return state.key === resetKey ? state.left : seconds
}

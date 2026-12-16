import { useEffect, useRef, type RefObject } from 'react'
import { getClip, type AvQuestion } from '../../media/clip'
import { createClipController, type ClipController } from '../../media/controller'
import { usePlayStore } from '../../store/playStore'
import { useEngineFactory } from './engineContext'

/**
 * Une el motor, el controlador del fragmento y el store de juego: crea el reproductor,
 * ejecuta cada petición de reproducción una vez e informa del estado real.
 */
export function useClipPlayer(question: AvQuestion, host: RefObject<HTMLElement | null>) {
  const factory = useEngineFactory()
  const controller = useRef<ClipController | null>(null)
  const attempt = usePlayStore((s) => s.mediaAttempt)
  const request = usePlayStore((s) => s.playbackRequest)
  // Las peticiones anteriores a este montaje no son para este reproductor
  const handled = useRef(usePlayStore.getState().playbackRequest?.id ?? 0)
  const questionRef = useRef(question)
  useEffect(() => {
    questionRef.current = question
  })

  useEffect(() => {
    const { reportPlayback } = usePlayStore.getState()
    const current = questionRef.current
    // El controlador se crea tras el motor, pero los eventos del motor lo necesitan
    const engine = factory({
      media: current.media,
      kind: current.type,
      host: host.current,
      events: {
        onEnded: () => controller.current?.handleNativeEnd(),
        onError: (error) => reportPlayback({ status: 'error', error }),
      },
    })
    const clip = createClipController({
      engine,
      getClip: () => getClip(questionRef.current, usePlayStore.getState().playback.step),
      report: reportPlayback,
    })
    controller.current = clip
    return () => {
      clip.destroy()
      controller.current = null
    }
  }, [factory, host, attempt])

  useEffect(() => {
    if (!request || request.id <= handled.current) return
    handled.current = request.id
    const c = controller.current
    if (c && request.kind !== 'retry') {
      if (request.kind === 'play') void c.play()
      else if (request.kind === 'pause') c.pause()
      else if (request.kind === 'replay') void c.replay()
      else void c.extend()
    }
  }, [request])
}

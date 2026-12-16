import { fileUrl } from './clip'
import { ERROR_FILE, type EngineFactory } from './engine'

/** Motor de archivos propios o enlaces directos, sobre `<audio>` o `<video>`. */
export const createHtmlEngine: EngineFactory = ({ media, kind, host, events }) => {
  if (media.kind !== 'file') throw new Error('createHtmlEngine solo admite archivos')
  const el = document.createElement(kind)
  el.preload = 'auto'
  el.src = fileUrl(media.src, import.meta.env.BASE_URL)
  if (el instanceof HTMLVideoElement) {
    el.playsInline = true
    el.className = 'media__video'
  }
  host?.append(el)

  let destroyed = false
  let failed = false
  const fail = () => {
    if (destroyed || failed) return
    failed = true
    events.onError(ERROR_FILE(kind))
  }
  const ended = () => {
    if (!destroyed) events.onEnded()
  }
  el.addEventListener('error', fail)
  el.addEventListener('ended', ended)

  return {
    async play() {
      try {
        await el.play()
        return 'started'
      } catch (e) {
        const name = e instanceof DOMException ? e.name : ''
        if (name === 'NotAllowedError') return 'blocked'
        if (name !== 'AbortError') fail()
        return 'failed'
      }
    },
    pause: () => el.pause(),
    seek: (seconds) => {
      el.currentTime = seconds
    },
    time: () => el.currentTime,
    destroy() {
      destroyed = true
      el.removeEventListener('error', fail)
      el.removeEventListener('ended', ended)
      el.pause()
      el.remove()
    },
  }
}

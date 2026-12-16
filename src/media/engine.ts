/** Motor de reproducción: lo que el controlador necesita de un reproductor concreto. */
export interface EngineEvents {
  /** El medio llegó a su final natural. */
  onEnded: () => void
  /** Fallo de carga o de reproducción, con mensaje en español para el público. */
  onError: (message: string) => void
}

export interface MediaEngine {
  /** `blocked`: el navegador exige un gesto del usuario; `failed`: ya se avisó con `onError`. */
  play: () => Promise<'started' | 'blocked' | 'failed'>
  pause: () => void
  seek: (seconds: number) => void
  time: () => number
  destroy: () => void
}

export interface EngineRequest {
  media: import('../domain').Media
  kind: 'audio' | 'video'
  /** Contenedor donde el motor puede insertar su elemento. */
  host: HTMLElement | null
  events: EngineEvents
}

export type EngineFactory = (request: EngineRequest) => MediaEngine

const WITH_ARTICLE = { audio: 'el audio', video: 'el vídeo', image: 'la imagen' } as const
export const ERROR_FILE = (kind: 'audio' | 'video' | 'image') =>
  `No se ha podido cargar ${WITH_ARTICLE[kind]}. Comprueba que el archivo existe y que su formato es compatible.`
export const ERROR_YOUTUBE_UNAVAILABLE =
  'El vídeo de YouTube no está disponible o no permite reproducirse aquí.'
export const ERROR_YOUTUBE_OFFLINE =
  'No se ha podido conectar con YouTube. Comprueba la conexión a internet.'

import { createContext, useContext } from 'react'
import type { EngineFactory } from '../../media/engine'
import { createHtmlEngine } from '../../media/htmlEngine'
import { createYoutubeEngine } from '../../media/youtubeEngine'

const defaultFactory: EngineFactory = (request) =>
  request.media.kind === 'youtube' ? createYoutubeEngine(request) : createHtmlEngine(request)

const EngineContext = createContext<EngineFactory>(defaultFactory)

/** Permite sustituir los motores reales (los tests inyectan uno falso). */
export const EngineProvider = EngineContext.Provider
export const useEngineFactory = () => useContext(EngineContext)

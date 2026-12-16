import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { usePlayStore } from '../../store/playStore'
import { audioFile, renderStage } from './testUtils'

const status = () => screen.getByRole('status')
const click = (name: string) =>
  act(() => void fireEvent.click(screen.getByRole('button', { name })))
const tick = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const flush = () => act(async () => void (await Promise.resolve()))

describe('MediaStage · audio y vídeo (US1)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('muestra el reproductor detenido, con «Reproducir» y la explicación, y no suena nada', () => {
    const { last } = renderStage({ ...audioFile })
    expect(screen.getByRole('group', { name: 'Reproductor de audio' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Pulsa Reproducir para empezar')
    expect(status()).toHaveTextContent('Detenido')
    expect(last().calls).toEqual([])
  })

  it('«Reproducir» empieza en el inicio del fragmento y se detiene sola en el fin', async () => {
    const { last } = renderStage({
      ...audioFile,
      media: { kind: 'file', src: 'a.wav', start: 1, end: 3 },
    })
    click('Reproducir')
    await flush()
    expect(last().calls).toEqual(['seek:1', 'play'])
    expect(status()).toHaveTextContent('Reproduciendo')
    last().setTime(3.02)
    tick(100)
    expect(last().calls.at(-1)).toBe('pause')
    expect(status()).toHaveTextContent('Fragmento terminado')
  })

  it('«Pausar» y «Reproducir» continúan; «Repetir fragmento» vuelve al inicio', async () => {
    const { last } = renderStage({ ...audioFile })
    click('Reproducir')
    await flush()
    last().setTime(4)
    click('Pausar')
    expect(status()).toHaveTextContent('En pausa')
    click('Reproducir')
    await flush()
    expect(last().calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:1'])
    click('Repetir fragmento')
    await flush()
    expect(last().calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:1', 'seek:1'])
  })

  it('una orden del presentador (por el store) reproduce igual que el botón', async () => {
    const { last, command } = renderStage({ ...audioFile })
    command('play')
    await flush()
    expect(last().calls).toEqual(['seek:1', 'play'])
    expect(usePlayStore.getState().playback.status).toBe('playing')
  })

  it('al desmontar la pregunta destruye el motor (no queda sonido)', () => {
    const { last, unmount } = renderStage({ ...audioFile })
    unmount()
    expect(last().destroyed).toBe(true)
  })

  it('el final natural del archivo termina el fragmento', async () => {
    const { last } = renderStage({ type: 'audio', media: { kind: 'file', src: 'a.wav' } })
    click('Reproducir')
    await flush()
    act(() => last().emitEnded())
    expect(status()).toHaveTextContent('Fragmento terminado')
  })

  it('vídeo de archivo: grupo «Reproductor de vídeo» y sin cubierta', () => {
    renderStage({ type: 'video', media: { kind: 'file', src: 'v.mp4' } })
    expect(screen.getByRole('group', { name: 'Reproductor de vídeo' })).toBeInTheDocument()
    expect(screen.queryByText('Vídeo listo')).not.toBeInTheDocument()
  })

  it('vídeo de YouTube: cubierto salvo mientras suena', async () => {
    const { last } = renderStage({
      type: 'video',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 1, end: 9 },
    })
    expect(screen.getByText('Vídeo listo')).toBeInTheDocument()
    click('Reproducir')
    await flush()
    expect(screen.queryByText(/^Vídeo (listo|en pausa)$/)).not.toBeInTheDocument()
    click('Pausar')
    expect(screen.getByText('Vídeo en pausa')).toBeInTheDocument()
    last().setTime(9)
    click('Reproducir')
    await flush()
    tick(100)
    expect(screen.getByText('Fin del fragmento')).toBeInTheDocument()
  })

  it('audio de YouTube: la imagen nunca se muestra', async () => {
    renderStage({
      type: 'audio',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 1, end: 9 },
    })
    expect(screen.getByText('Solo audio')).toBeInTheDocument()
    click('Reproducir')
    await flush()
    expect(screen.getByText('Solo audio')).toBeInTheDocument()
  })
})

describe('MediaStage · bloqueo del navegador (US2)', () => {
  it('si el navegador bloquea el sonido, queda en pausa con aviso; un clic real lo desbloquea', async () => {
    const { last, command } = renderStage({ ...audioFile })
    last().blockPlay()
    command('play')
    await flush()
    expect(status()).toHaveTextContent('En pausa')
    expect(screen.getByRole('alert')).toHaveTextContent('El navegador ha bloqueado el sonido')
    expect(usePlayStore.getState().playback.blocked).toBe(true)
    click('Reproducir')
    await flush()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(status()).toHaveTextContent('Reproduciendo')
  })

  it('dos órdenes play seguidas no rompen el estado', async () => {
    const { last, command } = renderStage({ ...audioFile })
    command('play')
    command('play')
    await flush()
    expect(status()).toHaveTextContent('Reproduciendo')
    expect(last().calls.filter((c) => c === 'play')).toHaveLength(1)
  })

  it('una orden ya cursada antes de abrir esta pregunta no se ejecuta', async () => {
    usePlayStore.setState({ playbackRequest: { id: 7, kind: 'play' } })
    const { last } = renderStage({ ...audioFile })
    await flush()
    expect(last().calls).toEqual([])
  })
})

describe('MediaStage · pistas (US3)', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())
  const steps = {
    type: 'audio',
    media: { kind: 'file', src: 'a.wav', start: 1, end: 9 },
    revealSteps: [3, 5, 7],
  } as unknown as Parameters<typeof renderStage>[0]

  it('se detiene en el primer paso, «Siguiente pista» continúa sin volver al inicio y nunca pasa del límite', async () => {
    const { last } = renderStage(steps)
    expect(screen.getByText('Pista 1 de 3')).toBeInTheDocument()
    click('Reproducir')
    await flush()
    last().setTime(3)
    tick(100)
    expect(status()).toHaveTextContent('Fragmento terminado')

    click('Siguiente pista')
    await flush()
    expect(screen.getByText('Pista 2 de 3')).toBeInTheDocument()
    expect(status()).toHaveTextContent('Reproduciendo')
    expect(last().calls.filter((c) => c.startsWith('seek'))).toEqual(['seek:1'])
    last().setTime(4.9)
    tick(100)
    expect(status()).toHaveTextContent('Reproduciendo')
    last().setTime(5)
    tick(100)
    expect(status()).toHaveTextContent('Fragmento terminado')

    click('Repetir fragmento')
    await flush()
    expect(last().calls.at(-2)).toBe('seek:1')
    last().setTime(5.1)
    tick(100)
    expect(status()).toHaveTextContent('Fragmento terminado')
  })

  it('en la última pista el botón queda desactivado', async () => {
    renderStage(steps)
    click('Siguiente pista')
    click('Siguiente pista')
    expect(screen.getByText('Pista 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente pista' })).toBeDisabled()
  })

  it('sin pistas no hay controles de pista', () => {
    renderStage({ ...audioFile })
    expect(screen.queryByRole('button', { name: 'Siguiente pista' })).not.toBeInTheDocument()
  })
})

describe('MediaStage · imagen y fallos (US4)', () => {
  it('imagen: se muestra con alt neutro y sin controles de reproducción', () => {
    renderStage({ type: 'image', src: 'media/imagen.svg' })
    const img = screen.getByRole('img', { name: 'Imagen de la pregunta' })
    expect(img.getAttribute('src')).toMatch(/media\/imagen\.svg$/)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('imagen que falla: mensaje, «Reintentar» recarga y limpia el error', async () => {
    renderStage({ type: 'image', src: 'media/imagen.svg' })
    fireEvent.error(screen.getByRole('img', { name: 'Imagen de la pregunta' }))
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido cargar la imagen')
    expect(usePlayStore.getState().playback.status).toBe('error')
    click('Reintentar')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Imagen de la pregunta' })).toBeInTheDocument()
    expect(usePlayStore.getState().playback.status).toBe('idle')
  })

  it('un error del motor muestra el mensaje y «Reintentar» crea un motor nuevo', async () => {
    const { last, engines } = renderStage({ ...audioFile })
    act(() => last().emitError('No se ha podido cargar el audio. Prueba otra vez.'))
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido cargar el audio')
    expect(status()).toHaveTextContent('Error de carga')
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    click('Reintentar')
    expect(engines).toHaveLength(2)
    expect(engines[0]!.destroyed).toBe(true)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
  })
})

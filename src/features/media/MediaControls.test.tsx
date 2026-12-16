import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PlaybackView } from '../../media/playback'
import { MediaControls } from './MediaControls'

const view = (over: Partial<PlaybackView> = {}): PlaybackView => ({
  status: 'idle',
  step: 0,
  blocked: false,
  error: null,
  ...over,
})

function setup(props: Partial<React.ComponentProps<typeof MediaControls>> = {}, playback = view()) {
  const onCommand = vi.fn()
  render(
    <MediaControls
      kind="audio"
      playback={playback}
      stepCount={0}
      onCommand={onCommand}
      {...props}
    />,
  )
  return { onCommand }
}

describe('MediaControls · US1', () => {
  it('detenido: «Reproducir», «Repetir fragmento» y estado «Detenido»', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Repetir fragmento' })).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent('Detenido')
  })

  it('reproduciendo: el botón principal pasa a «Pausar»', () => {
    setup({}, view({ status: 'playing' }))
    expect(screen.queryByRole('button', { name: 'Reproducir' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Reproduciendo')
  })

  it.each([
    ['paused', 'En pausa'],
    ['ended', 'Fragmento terminado'],
  ] as const)('texto de estado para %s', (status, text) => {
    setup({}, view({ status }))
    expect(screen.getByRole('status')).toHaveTextContent(text)
  })

  it('cada botón envía su comando', async () => {
    const user = userEvent.setup()
    const { onCommand } = setup()
    await user.click(screen.getByRole('button', { name: 'Reproducir' }))
    await user.click(screen.getByRole('button', { name: 'Repetir fragmento' }))
    expect(onCommand.mock.calls).toEqual([['play'], ['replay']])
  })

  it('«Pausar» envía pause', async () => {
    const user = userEvent.setup()
    const { onCommand } = setup({}, view({ status: 'playing' }))
    await user.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(onCommand).toHaveBeenCalledWith('pause')
  })

  it('es operable con teclado (Tab y Enter / Espacio)', async () => {
    const user = userEvent.setup()
    const { onCommand } = setup()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Reproducir' })).toHaveFocus()
    await user.keyboard('{Enter}')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Repetir fragmento' })).toHaveFocus()
    await user.keyboard(' ')
    expect(onCommand.mock.calls).toEqual([['play'], ['replay']])
  })

  it('la ayuda de autoplay solo aparece detenido y cuando se pide', () => {
    const { unmount } = render(
      <MediaControls
        kind="audio"
        playback={view()}
        stepCount={0}
        onCommand={vi.fn()}
        autoplayHelp
      />,
    )
    expect(screen.getByRole('note')).toHaveTextContent(
      'Pulsa Reproducir para empezar: el navegador no deja iniciar el sonido solo.',
    )
    unmount()
    render(
      <MediaControls
        kind="audio"
        playback={view({ status: 'playing' })}
        stepCount={0}
        onCommand={vi.fn()}
        autoplayHelp
      />,
    )
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('sin pistas no hay controles de pista', () => {
    setup()
    expect(screen.queryByRole('button', { name: 'Siguiente pista' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Pista \d/)).not.toBeInTheDocument()
  })

  it('con disabled todos los botones quedan desactivados', () => {
    setup({ disabled: true })
    for (const b of screen.getAllByRole('button')) expect(b).toBeDisabled()
  })
})

describe('MediaControls · pistas (US3)', () => {
  it('muestra «Pista k de N» y envía nextStep con la pista vista', async () => {
    const user = userEvent.setup()
    const { onCommand } = setup({ stepCount: 3 }, view({ step: 1 }))
    expect(screen.getByText('Pista 2 de 3')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Siguiente pista' }))
    expect(onCommand).toHaveBeenCalledWith('nextStep', 1)
  })

  it('«Siguiente pista» queda desactivado en la última', () => {
    setup({ stepCount: 3 }, view({ step: 2 }))
    expect(screen.getByText('Pista 3 de 3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Siguiente pista' })).toBeDisabled()
  })
})

describe('MediaControls · bloqueo y errores', () => {
  it('con blocked avisa de qué hacer', () => {
    setup({}, view({ status: 'paused', blocked: true }))
    expect(screen.getByRole('alert')).toHaveTextContent(
      'El navegador ha bloqueado el sonido. Pulsa «Reproducir» una vez en la pantalla de juego; después podrás controlarlo desde el presentador.',
    )
  })

  it('con error muestra el mensaje y «Reintentar», y desactiva el resto', async () => {
    const user = userEvent.setup()
    const { onCommand } = setup(
      {},
      view({ status: 'error', error: 'No se ha podido cargar el audio.' }),
    )
    expect(screen.getByRole('alert')).toHaveTextContent('No se ha podido cargar el audio.')
    expect(screen.getByRole('button', { name: 'Reproducir' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onCommand).toHaveBeenCalledWith('retry')
  })

  it('imagen: sin controles de reproducción; solo «Reintentar» si falla', () => {
    const { unmount } = render(
      <MediaControls kind="image" playback={view()} stepCount={0} onCommand={vi.fn()} />,
    )
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    unmount()
    render(
      <MediaControls
        kind="image"
        playback={view({ status: 'error', error: 'No se ha podido cargar la imagen.' })}
        stepCount={0}
        onCommand={vi.fn()}
      />,
    )
    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  })
})

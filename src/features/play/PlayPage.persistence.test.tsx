import { cleanup, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { usePlayStore } from '../../store/playStore'
import { renderPlay, resetPlay } from './testUtils'

describe('PlayPage: persistencia', () => {
  beforeEach(() => resetPlay())

  it('US6-1: tras recargar se recupera el marcador, las casillas y la casilla abierta', async () => {
    renderPlay()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c2 200' }))
    cleanup()
    usePlayStore.setState({ game: null, state: null }) // simula la recarga: solo queda localStorage
    renderPlay()
    expect(screen.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Categoría c1 100, usada' })).toBeDisabled()
    expect(
      screen.getByRole('dialog', { name: 'Pregunta de Categoría c2 por 200' }),
    ).toBeInTheDocument()
  })

  it('US6-2: un estado corrupto se descarta con aviso y se empieza de nuevo', () => {
    localStorage.setItem('respardy:play:v2', '{roto')
    renderPlay()
    expect(screen.getByRole('status')).toHaveTextContent(/guardada/i)
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toBeEnabled()
  })

  it('US6-2: un estado de otra partida se descarta', () => {
    localStorage.setItem(
      'respardy:play:v2',
      JSON.stringify({ version: 2, game: { ...buildGame(), id: 'otra' }, state: {} }),
    )
    renderPlay()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})

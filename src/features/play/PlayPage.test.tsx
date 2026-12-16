import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { MemoryRouter } from 'react-router-dom'
import { render } from '@testing-library/react'
import { usePlayStore } from '../../store/playStore'
import { PlayPage } from './PlayPage'
import { renderPlay, resetPlay } from './testUtils'

describe('PlayPage', () => {
  beforeEach(() => resetPlay())

  it('muestra el título de la partida', () => {
    renderPlay(buildGame({ title: 'Cumple de Lucía' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Cumple de Lucía' })).toBeInTheDocument()
  })

  it('con una partida inválida lista los errores en lugar del tablero', () => {
    renderPlay({ schemaVersion: 1 } as never)
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument()
  })

  it('sin prop game reanuda la partida guardada', () => {
    usePlayStore.getState().start(buildGame({ title: 'Guardada' }))
    usePlayStore.setState({ game: null, state: null })
    render(
      <MemoryRouter>
        <PlayPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Guardada' })).toBeInTheDocument()
  })

  it('sin prop game ni partida guardada muestra el estado vacío con enlace al editor', () => {
    render(
      <MemoryRouter>
        <PlayPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('No hay ninguna partida en curso')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir al editor' })).toHaveAttribute('href', '/editor')
  })
})

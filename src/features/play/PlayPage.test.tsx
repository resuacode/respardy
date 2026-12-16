import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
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
})

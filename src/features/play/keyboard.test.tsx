import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderPlay, resetPlay } from './testUtils'

describe('SC-006: operable solo con teclado', () => {
  beforeEach(() => resetPlay())

  it('elegir casilla, revelar y acertar con Tab y Enter', async () => {
    const user = userEvent.setup()
    renderPlay()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Categoría c1 100' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('dialog')).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Revelar respuesta' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByText('Respuesta')).toBeInTheDocument()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Acierto' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
  })
})

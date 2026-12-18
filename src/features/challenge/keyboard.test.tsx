import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderPlay, resetPlay } from '../play/testUtils'
import { challengeGame } from './testUtils'

describe('Reto: operable solo con teclado (SC-006)', () => {
  beforeEach(() => resetPlay())

  it('un reto completo con Tab y Enter sin perder el foco', async () => {
    const user = userEvent.setup()
    renderPlay(challengeGame())
    await user.click(screen.getByRole('button', { name: 'Categoría c1 100' }))
    expect(screen.getByRole('dialog')).toHaveFocus()

    await user.tab()
    expect(screen.getByRole('combobox', { name: 'Quién actúa' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Empezar' })).toHaveFocus()
    await user.keyboard('{Enter}')

    // El mismo botón pasa a «Terminar ya» y conserva el foco
    expect(screen.getByRole('button', { name: 'Terminar ya' })).toHaveFocus()
    await user.keyboard('{Enter}')

    // En el juicio el foco no se pierde: el siguiente Tab llega a las acciones
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
    await user.tab()
    expect(screen.getByRole('button', { name: 'Revelar respuesta' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Acierto' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
  })

  it('la pizarra se alcanza por teclado: «Deshacer trazo» y «Borrar todo»', async () => {
    const user = userEvent.setup()
    renderPlay(challengeGame())
    await user.click(screen.getByRole('button', { name: 'Categoría c1 200' }))
    await user.click(screen.getByRole('button', { name: 'Empezar' }))
    screen.getByRole('button', { name: 'Terminar ya' }).focus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Deshacer trazo' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toHaveFocus()
  })
})

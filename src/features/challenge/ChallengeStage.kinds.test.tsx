import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { renderPlay, resetPlay } from '../play/testUtils'
import { SECRET, challengeGame } from './testUtils'

const rules = [
  ['Categoría c1 100', /Mímica.*sin hablar.*Tu equipo adivina/s],
  ['Categoría c1 200', /Dibujo.*sin hablar ni escribir letras o números.*Tu equipo adivina/s],
  ['Categoría c1 300', /Imitación.*sonido, voz o personaje/s],
] as const

describe('ChallengeStage · tipos de reto (US4)', () => {
  beforeEach(() => resetPlay())

  for (const [cell, rule] of rules) {
    it(`${cell}: muestra su etiqueta y regla, sin el secreto`, async () => {
      renderPlay(challengeGame())
      await userEvent.click(screen.getByRole('button', { name: cell }))
      expect(screen.getByRole('region', { name: 'Reto' })).toHaveTextContent(rule)
      expect(document.body).not.toHaveTextContent(SECRET)
    })
  }

  it('con robo activo, en el juicio, la región del reto sigue visible', async () => {
    renderPlay(challengeGame())
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 200' }))
    await userEvent.click(screen.getByRole('button', { name: 'Empezar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Terminar ya' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    expect(screen.getByRole('group', { name: 'Equipo que roba' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Reto' })).toHaveTextContent(/Dibujo/)
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { createMemoryBus } from '../../sync/testUtils'
import { ANSWER, SECRET, challengeGame } from '../challenge/testUtils'
import { PlayPage } from './PlayPage'
import { resetPlay } from './testUtils'

const cases = [
  ['mímica', 'Categoría c1 100', 'mime'],
  ['dibujo', 'Categoría c1 200', 'drawing'],
  ['imitación', 'Categoría c1 300', 'imitation'],
] as const

function renderGame(withPresenter: boolean) {
  const bus = createMemoryBus()
  if (withPresenter) bus.transport().post({ t: 'hello', id: 'P' })
  return render(
    <MemoryRouter>
      <PlayPage game={challengeGame()} connect={() => bus.transport()} />
    </MemoryRouter>,
  )
}

/** Textos y atributos que un lector de pantalla o el público podrían ver. */
function exposed(): string {
  const out: string[] = [document.body.textContent ?? '']
  for (const el of document.body.querySelectorAll('*'))
    for (const name of ['aria-label', 'alt', 'title', 'aria-description', 'placeholder', 'value'])
      out.push(el.getAttribute(name) ?? '')
  return out.join('\n')
}

const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

describe('PlayPage · privacidad del secreto en los retos (US2)', () => {
  beforeEach(() => resetPlay())

  for (const withPresenter of [false, true]) {
    for (const [label, cell, kind] of cases) {
      it(`${label}: ni el secreto ni la respuesta se ven antes de revelar (${
        withPresenter ? 'con' : 'sin'
      } presentador)`, async () => {
        renderGame(withPresenter)
        await click(cell)
        const hidden = () => {
          expect(exposed()).not.toContain(SECRET)
          expect(exposed()).not.toContain(ANSWER)
        }
        hidden() // preparación
        await click('Empezar')
        hidden() // en marcha
        await click('Terminar ya')
        hidden() // juicio
        await click('Revelar respuesta')
        expect(exposed()).toContain(`${SECRET}-${kind}`)
        expect(screen.getAllByText(`${SECRET}-${kind}`)).toHaveLength(1)
      })
    }
  }

  it('avisa de que el secreto solo se ve en la ventana del presentador', async () => {
    renderGame(false)
    await click('Categoría c1 100')
    expect(screen.getByRole('note')).toHaveTextContent(/solo se ve en la ventana del presentador/i)
  })
})

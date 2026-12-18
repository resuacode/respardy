import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { challengeGame, SECRET } from '../challenge/testUtils'
import { renderPlay, resetPlay } from './testUtils'

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const queryButton = (name: string) => screen.queryByRole('button', { name })

describe('QuestionModal: reto (006)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    resetPlay()
  })
  afterEach(() => vi.useRealTimers())

  it('US1-1: al abrir muestra el enunciado, la fase, el tiempo parado y «Empezar»', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('Pregunta de 100')).toBeInTheDocument()
    expect(within(dialog).getByRole('status')).toHaveTextContent('Preparación')
    expect(within(dialog).getByRole('timer')).toHaveTextContent('5 s')
    expect(queryButton('Empezar')).toBeInTheDocument()
    expect(screen.queryByText(/próximamente/i)).not.toBeInTheDocument()
  })

  it('US1-8: Acierto, Fallo y Revelar solo están disponibles en el juicio; Saltar siempre', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    for (const name of ['Acierto', 'Fallo', 'Revelar respuesta']) {
      expect(queryButton(name)).not.toBeInTheDocument()
    }
    expect(queryButton('Saltar')).toBeInTheDocument()
    await click('Empezar')
    expect(queryButton('Acierto')).not.toBeInTheDocument()
    expect(queryButton('Saltar')).toBeInTheDocument()
    await click('Terminar ya')
    for (const name of ['Acierto', 'Fallo', 'Revelar respuesta']) {
      expect(queryButton(name)).toBeInTheDocument()
    }
  })

  it('US1-2/4: «Empezar» pasa a «En marcha», el tiempo corre y «Terminar ya» lleva al juicio', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    expect(screen.getByRole('status')).toHaveTextContent('En marcha')
    act(() => void vi.advanceTimersByTime(2000))
    expect(screen.getByRole('timer')).toHaveTextContent('3 s')
    await click('Terminar ya')
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
  })

  it('US1-3: al agotarse el tiempo pasa solo al juicio', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    act(() => void vi.advanceTimersByTime(6000))
    expect(screen.getByRole('timer')).toHaveTextContent('¡Tiempo!')
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
  })

  it('US1-5: en el juicio «Acierto» suma los puntos al equipo que actúa', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    await click('Terminar ya')
    await click('Acierto')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
  })

  it('US1-6: «Fallo» con robo abre el equipo que roba y mantiene el juicio', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    await click('Terminar ya')
    await click('Fallo')
    const group = screen.getByRole('group', { name: 'Equipo que roba' })
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
    await userEvent.click(within(group).getByRole('button', { name: 'Equipo B' }))
    // El equipo que roba se juzga directamente, sin repetir la preparación
    expect(screen.getByRole('status')).toHaveTextContent('Juicio')
    await click('Acierto')
    expect(screen.getByRole('listitem', { name: /Equipo B: 100 puntos/ })).toBeInTheDocument()
  })

  it('US1-7: «Saltar» descarta el reto y la casilla siguiente empieza en preparación', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    await click('Saltar')
    await click('Categoría c1 200')
    expect(screen.getByRole('status')).toHaveTextContent('Preparación')
    expect(screen.getByRole('timer')).toHaveTextContent('5 s')
  })

  it('US1-9: «Revelar respuesta» muestra el secreto en el juicio', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await click('Empezar')
    await click('Terminar ya')
    expect(screen.queryByText(new RegExp(SECRET))).not.toBeInTheDocument()
    await click('Revelar respuesta')
    expect(screen.getByRole('heading', { name: 'Secreto' })).toBeInTheDocument()
    expect(screen.getByText(`${SECRET}-mime`)).toBeInTheDocument()
  })
})

describe('QuestionModal: quién actúa (US3)', () => {
  beforeEach(() => resetPlay())

  it('categoría individual: anuncia al miembro del turno, sin selector', async () => {
    renderPlay(challengeGame())
    await click('Categoría c2 100')
    expect(screen.getByText('Actúa: Ana (Equipo A)')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
  })

  it('categoría colectiva con miembros: elige un miembro y se muestra', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    expect(screen.getByText('Actúa: Equipo A')).toBeInTheDocument()
    const select = screen.getByRole('combobox', { name: 'Quién actúa' })
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Sin indicar', 'Ana', 'Luis'])
    await userEvent.selectOptions(select, 'Luis')
    expect(screen.getByText('Actúa: Luis (Equipo A)')).toBeInTheDocument()
    await click('Empezar')
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
    expect(screen.getByText('Actúa: Luis (Equipo A)')).toBeInTheDocument()
  })

  it('equipo sin miembros: solo el nombre del equipo y sin selector', async () => {
    renderPlay(challengeGame())
    await click('Pasar turno')
    await click('Categoría c1 100')
    expect(screen.getByText('Actúa: Equipo B')).toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Quién actúa' })).not.toBeInTheDocument()
  })

  it('el actor elegido se olvida al cambiar de casilla', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100')
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Quién actúa' }), 'Luis')
    await click('Saltar')
    await click('Categoría c1 200')
    expect(screen.queryByText(/Luis/)).not.toBeInTheDocument()
    expect(screen.getByText(/^Actúa: Equipo/)).toBeInTheDocument()
  })
})

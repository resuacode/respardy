import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLeader } from '../../sync/leader'
import { createMemoryBus } from '../../sync/testUtils'
import { usePlayStore } from '../../store/playStore'
import { challengeGame, drawStroke, SECRET } from '../challenge/testUtils'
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

describe('QuestionModal: pizarra del dibujo (US5)', () => {
  beforeEach(() => resetPlay())
  const board = () => screen.getByRole('img', { name: 'Pizarra de dibujo' })
  const stroke = [
    { x: 10, y: 10 },
    { x: 60, y: 40 },
  ]

  it('solo el reto de dibujo tiene pizarra', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 100') // mímica
    expect(screen.queryByRole('group', { name: 'Pizarra' })).not.toBeInTheDocument()
    await click('Saltar')
    await click('Categoría c1 200') // dibujo
    expect(screen.getByRole('group', { name: 'Pizarra' })).toBeInTheDocument()
  })

  it('bloqueada en preparación, se dibuja en marcha y queda congelada en el juicio', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 200')
    drawStroke(board(), stroke)
    expect(board().querySelectorAll('polyline')).toHaveLength(0)
    await click('Empezar')
    drawStroke(board(), stroke)
    expect(board().querySelectorAll('polyline')).toHaveLength(1)
    await click('Terminar ya')
    drawStroke(board(), stroke)
    expect(board().querySelectorAll('polyline')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Deshacer trazo' })).toBeDisabled()
  })

  it('los trazos se conservan al abrir el robo y se descartan al cambiar de casilla', async () => {
    renderPlay(challengeGame())
    await click('Categoría c1 200')
    await click('Empezar')
    drawStroke(board(), stroke)
    await click('Terminar ya')
    await click('Fallo')
    expect(board().querySelectorAll('polyline')).toHaveLength(1)
    const group = screen.getByRole('group', { name: 'Equipo que roba' })
    await userEvent.click(within(group).getByRole('button', { name: 'Equipo B' }))
    expect(board().querySelectorAll('polyline')).toHaveLength(1)
    await click('Saltar')
    await click('Categoría c1 300')
    await click('Saltar')
    expect(screen.queryByRole('img', { name: 'Pizarra de dibujo' })).not.toBeInTheDocument()
  })

  it('la pizarra de una casilla nueva empieza vacía', async () => {
    const game = challengeGame()
    game.categories[0]!.questions.push({ ...game.categories[0]!.questions[1]!, points: 400 })
    game.rows = [100, 200, 300, 400]
    for (const c of game.categories.slice(1))
      c.questions.push({ ...c.questions[1]!, points: 400 } as never)
    renderPlay(game)
    await click('Categoría c1 200')
    await click('Empezar')
    drawStroke(board(), stroke)
    expect(board().querySelectorAll('polyline')).toHaveLength(1)
    await click('Saltar')
    await click('Categoría c1 400')
    expect(board().querySelectorAll('polyline')).toHaveLength(0)
  })
})

describe('Pizarra: nada de trazos en el estado compartido (US5-8)', () => {
  it('la instantánea publicada solo añade «challenge» y no contiene trazos', async () => {
    resetPlay()
    usePlayStore.getState().start(challengeGame())
    usePlayStore.getState().dispatch({ type: 'selectCell', categoryId: 'c1', value: 200 })
    const bus = createMemoryBus()
    const leader = createLeader({ transport: bus.transport(), id: 'L' })
    const other = bus.transport()
    const seen: unknown[] = []
    other.subscribe((d) => seen.push(d))
    leader.activate()
    usePlayStore.getState().challengeCommand({ command: 'start' })
    const last = seen.at(-1) as Record<string, unknown>
    expect(Object.keys(last).sort()).toEqual(
      [
        'challenge',
        'game',
        'leaderId',
        'playback',
        'rev',
        'revealed',
        'state',
        't',
        'timeLeft',
        'timeTotal',
      ].sort(),
    )
    expect(JSON.stringify(last.challenge)).toBe('{"phase":"running","actor":null}')
    leader.stop()
  })
})

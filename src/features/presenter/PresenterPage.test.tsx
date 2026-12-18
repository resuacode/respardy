import { act, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import {
  buildCategory,
  buildGame,
  buildQuestion,
  buildTeam,
  play,
} from '../../domain/__fixtures__/builders'
import { PresenterPage } from './PresenterPage'
import { renderPresenter, select } from './testUtils'

const stealGame = () =>
  buildGame({
    teams: [buildTeam('a'), buildTeam('b')],
    settings: { penalizeWrong: false, allowSteal: true, timerDefault: 30 },
  })

describe('PresenterPage: vista privada (US1)', () => {
  it('FR-002: se identifica siempre como vista privada', () => {
    renderPresenter()
    expect(screen.getByRole('note')).toHaveTextContent('Vista del presentador: no proyectar')
  })

  it('muestra el título, «Conectado» y el marcador con el turno resaltado', () => {
    renderPresenter()
    expect(screen.getByRole('heading', { level: 1, name: 'Partida de prueba' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Conectado')
    expect(screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' })).toBeInTheDocument()
  })

  it('FR-003: con una pregunta abierta ve enunciado, respuesta privada y responsable', () => {
    renderPresenter({ actions: [select] })
    const region = screen.getByRole('region', { name: 'Pregunta abierta' })
    expect(within(region).getByText('Pregunta de 100')).toBeInTheDocument()
    expect(within(region).getByRole('heading', { name: 'Respuesta (privada)' })).toBeInTheDocument()
    expect(within(region).getByText('Respuesta')).toBeInTheDocument()
    expect(within(region).getByText('Responde: Equipo A')).toBeInTheDocument()
    expect(within(region).getByText('Respuesta oculta al público')).toBeInTheDocument()
  })

  it('indica cuándo la respuesta ya se muestra al público', () => {
    renderPresenter({ actions: [select], snapshot: { revealed: true } })
    expect(screen.getByText('Respuesta mostrada al público')).toBeInTheDocument()
  })

  it('FR-003: en opciones múltiples marca la correcta con texto, no solo con color', () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], {
          questions: [
            buildQuestion(100, {
              type: 'choice',
              options: ['Uno', 'Dos'],
              correctIndex: 1,
            } as never),
            buildQuestion(200),
          ],
        }),
        buildCategory('c2'),
      ],
    })
    renderPresenter({ game, actions: [select] })
    const items = within(screen.getByRole('list', { name: 'Opciones' })).getAllByRole('listitem')
    expect(items[0]).not.toHaveTextContent('✔ Correcta')
    expect(items[1]).toHaveTextContent('Dos')
    expect(items[1]).toHaveTextContent('✔ Correcta')
  })

  it('sin respuesta definida lo dice; en un reto muestra el secreto tras «Ver secreto»', async () => {
    const game = buildGame({
      categories: [
        buildCategory('c1', [100, 200], {
          questions: [
            buildQuestion(100, { answer: undefined }),
            buildQuestion(200, { type: 'challenge', kind: 'mime', secret: 'Un elefante' } as never),
          ],
        }),
        buildCategory('c2'),
      ],
    })
    const { unmount } = renderPresenter({ game, actions: [select] })
    expect(screen.getByText('Sin respuesta definida')).toBeInTheDocument()
    unmount()
    renderPresenter({ game, actions: [{ type: 'selectCell', categoryId: 'c1', value: 200 }] })
    expect(screen.queryByText('Secreto: Un elefante')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Ver secreto' }))
    expect(screen.getByText('Secreto: Un elefante')).toBeInTheDocument()
  })

  it('sin pregunta abierta no hay respuesta en pantalla', () => {
    renderPresenter()
    expect(screen.queryByRole('region', { name: 'Pregunta abierta' })).not.toBeInTheDocument()
    expect(screen.queryByText('Respuesta')).not.toBeInTheDocument()
  })

  it('FR-005: Acierto, Fallo y Revelar envían sus órdenes', async () => {
    const { orders } = renderPresenter({ actions: [select] })
    await userEvent.click(screen.getByRole('button', { name: 'Revelar respuesta' }))
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    await userEvent.click(screen.getByRole('button', { name: 'Fallo' }))
    expect(orders()).toEqual([
      { kind: 'reveal' },
      { kind: 'action', action: { type: 'markCorrect' } },
      { kind: 'action', action: { type: 'markWrong' } },
    ])
  })

  it('FR-005: tras un fallo con robo ofrece los equipos candidatos', async () => {
    const game = stealGame()
    const { orders } = renderPresenter({
      game,
      actions: [select, { type: 'markWrong' }],
    })
    const group = screen.getByRole('group', { name: 'Equipo que roba' })
    expect(screen.queryByRole('button', { name: 'Acierto' })).not.toBeInTheDocument()
    await userEvent.click(within(group).getByRole('button', { name: 'Equipo B' }))
    expect(orders()).toEqual([{ kind: 'action', action: { type: 'steal', teamId: 'b' } }])
  })

  it('FR-013: sin partida muestra el aviso y ningún control', () => {
    renderPresenter({ snapshot: { game: null, state: null } })
    expect(
      screen.getByText(/No hay ninguna partida abierta en la pantalla de juego/),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acierto' })).not.toBeInTheDocument()
  })

  it('FR-013: sin líder queda «Conectando…» y sin controles', () => {
    renderPresenter({ connected: false })
    expect(screen.getByRole('status')).toHaveTextContent('Conectando')
    expect(
      screen.getByText(/No hay ninguna partida abierta en la pantalla de juego/),
    ).toBeInTheDocument()
  })

  it('un rechazo de la orden se muestra como alerta', async () => {
    const { reject } = renderPresenter({ actions: [select] })
    await userEvent.click(screen.getByRole('button', { name: 'Acierto' }))
    reject('La partida ha cambiado; revisa el estado e inténtalo de nuevo.')
    expect(await screen.findByRole('alert')).toHaveTextContent('La partida ha cambiado')
  })

  it('FR-008: refleja los cambios del líder sin recargar', () => {
    const { publish, game } = renderPresenter({ actions: [select] })
    expect(screen.getByRole('region', { name: 'Pregunta abierta' })).toBeInTheDocument()
    publish({ state: play(game, []) })
    expect(screen.queryByRole('region', { name: 'Pregunta abierta' })).not.toBeInTheDocument()
  })
})

describe('PresenterPage: control completo (US2)', () => {
  it('FR-009: elegir casilla envía selectCell y las usadas están deshabilitadas', async () => {
    const { orders } = renderPresenter({
      actions: [select, { type: 'markCorrect' }],
    })
    expect(screen.getByRole('button', { name: 'Categoría c1 100, usada' })).toBeDisabled()
    await userEvent.click(screen.getByRole('button', { name: 'Categoría c1 200' }))
    expect(orders()).toEqual([
      { kind: 'action', action: { type: 'selectCell', categoryId: 'c1', value: 200 } },
    ])
  })

  it('FR-009: con una pregunta abierta el tablero no permite elegir otra casilla', () => {
    renderPresenter({ actions: [select] })
    expect(screen.getByRole('button', { name: 'Categoría c1 200' })).toBeDisabled()
  })

  it('FR-009: Saltar, Pasar turno y Deshacer envían sus órdenes', async () => {
    const { orders } = renderPresenter({ actions: [select] })
    await userEvent.click(screen.getByRole('button', { name: 'Saltar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Pasar turno' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(orders()).toEqual([
      { kind: 'action', action: { type: 'skip' } },
      { kind: 'action', action: { type: 'passTurn' } },
      { kind: 'action', action: { type: 'undo' } },
    ])
  })

  it('FR-009: Deshacer está deshabilitado sin historial', () => {
    renderPresenter()
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
  })

  it('FR-009: el ajuste manual envía adjustScore', async () => {
    const { orders } = renderPresenter()
    const form = screen.getByRole('group', { name: 'Ajustar puntos' })
    await userEvent.selectOptions(within(form).getByLabelText('Equipo'), 'b')
    await userEvent.type(within(form).getByLabelText('Puntos'), '-50')
    await userEvent.click(within(form).getByRole('button', { name: 'Aplicar' }))
    expect(orders()).toEqual([
      { kind: 'action', action: { type: 'adjustScore', teamId: 'b', delta: -50 } },
    ])
  })

  it('FR-011 (002): con la partida terminada muestra la clasificación con Deshacer y Nueva partida', async () => {
    const all = ['c1', 'c2'].flatMap((c) =>
      [100, 200].flatMap((v) => [
        { type: 'selectCell', categoryId: c, value: v } as const,
        { type: 'markCorrect' } as const,
      ]),
    )
    const { orders } = renderPresenter({ actions: all })
    expect(screen.getByRole('heading', { name: 'Clasificación' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Nueva partida' }))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    expect(orders()).toEqual([{ kind: 'newGame' }, { kind: 'action', action: { type: 'undo' } }])
  })

  it('FR-010: muestra el tiempo de la instantánea y avisa al agotarse', () => {
    const { publish } = renderPresenter({
      actions: [select],
      snapshot: { timeLeft: 12, timeTotal: 30 },
    })
    expect(screen.getByRole('timer')).toHaveTextContent('12 s')
    publish({ timeLeft: 0 })
    expect(screen.getByRole('timer')).toHaveTextContent('¡Tiempo!')
    // No resuelve la casilla por sí solo
    expect(screen.getByRole('region', { name: 'Pregunta abierta' })).toBeInTheDocument()
  })

  it('FR-010: sin tiempo conocido no pinta temporizador', () => {
    renderPresenter({ actions: [select] })
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })
})

describe('PresenterPage: robustez (US3)', () => {
  it('FR-018: al cambiar de partida no queda nada de la anterior', () => {
    const { publish } = renderPresenter({ actions: [select] })
    expect(screen.getByText('Respuesta')).toBeInTheDocument()
    const other = buildGame({ id: 'otra', title: 'Otra partida' })
    publish({ game: other, state: play(other, []) })
    expect(screen.getByRole('heading', { level: 1, name: 'Otra partida' })).toBeInTheDocument()
    expect(screen.queryByText('Respuesta')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Pregunta abierta' })).not.toBeInTheDocument()
  })

  it('FR-013: al irse el líder (bye) avisa y desactiva los controles; al volver se reconecta', () => {
    const { leader, publish } = renderPresenter({ actions: [select] })
    act(() => leader.post({ t: 'bye', id: 'L' }))
    expect(screen.getByText(/Desconectado/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acierto' })).not.toBeInTheDocument()
    publish()
    expect(screen.getByText('Conectado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Acierto' })).toBeInTheDocument()
  })

  it('FR-017: sin canal disponible lo indica y no hay controles', () => {
    render(
      <MemoryRouter>
        <PresenterPage connect={() => null} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Este navegador no permite sincronizar ventanas')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Acierto' })).not.toBeInTheDocument()
  })
})

import { describe, expect, it } from 'vitest'
import {
  INITIAL_CHALLENGE,
  NOT_A_CHALLENGE,
  NOT_STARTED,
  ACTOR_LOCKED,
  ACTOR_NOT_MEMBER,
  ACTOR_INDIVIDUAL,
  applyChallengeCommand,
  challengeSchema,
  type ChallengeView,
} from './challenge'

const ctx = { individual: false, members: ['Ana', 'Luis'] }
const view = (phase: ChallengeView['phase'], actor: string | null = null): ChallengeView => ({
  phase,
  actor,
})

describe('challenge · estado inicial y esquema', () => {
  it('empieza en preparación y sin actor', () => {
    expect(INITIAL_CHALLENGE).toEqual({ phase: 'preparation', actor: null })
  })

  it('el esquema acepta las tres fases y rechaza otra', () => {
    for (const phase of ['preparation', 'running', 'judging']) {
      expect(challengeSchema.safeParse({ phase, actor: null }).success).toBe(true)
    }
    expect(challengeSchema.safeParse({ phase: 'otra', actor: null }).success).toBe(false)
    expect(challengeSchema.safeParse({ phase: 'running' }).success).toBe(false)
  })

  it('exporta un mensaje para «no es un reto»', () => {
    expect(NOT_A_CHALLENGE).toBe('La pregunta abierta no es un reto.')
  })
})

describe('applyChallengeCommand · start y finish', () => {
  it('start: preparación → en marcha; en marcha y juicio no cambian', () => {
    expect(applyChallengeCommand(view('preparation'), { command: 'start' }, ctx)).toEqual({
      ok: true,
      view: view('running'),
    })
    expect(applyChallengeCommand(view('running'), { command: 'start' }, ctx)).toEqual({
      ok: true,
      view: view('running'),
    })
    expect(applyChallengeCommand(view('judging'), { command: 'start' }, ctx)).toEqual({
      ok: true,
      view: view('judging'),
    })
  })

  it('finish: en marcha → juicio; juicio no cambia; preparación se rechaza', () => {
    expect(applyChallengeCommand(view('running'), { command: 'finish' }, ctx)).toEqual({
      ok: true,
      view: view('judging'),
    })
    expect(applyChallengeCommand(view('judging'), { command: 'finish' }, ctx)).toEqual({
      ok: true,
      view: view('judging'),
    })
    expect(applyChallengeCommand(view('preparation'), { command: 'finish' }, ctx)).toEqual({
      ok: false,
      message: NOT_STARTED,
    })
  })

  it('conserva el actor elegido al avanzar de fase', () => {
    const r = applyChallengeCommand(view('preparation', 'Ana'), { command: 'start' }, ctx)
    expect(r).toEqual({ ok: true, view: view('running', 'Ana') })
  })
})

describe('applyChallengeCommand · actor', () => {
  it('acepta un miembro del equipo y null en preparación', () => {
    expect(
      applyChallengeCommand(view('preparation'), { command: 'actor', actor: 'Luis' }, ctx),
    ).toEqual({ ok: true, view: view('preparation', 'Luis') })
    expect(
      applyChallengeCommand(view('preparation', 'Luis'), { command: 'actor', actor: null }, ctx),
    ).toEqual({ ok: true, view: view('preparation') })
  })

  it('rechaza quien no es miembro', () => {
    expect(
      applyChallengeCommand(view('preparation'), { command: 'actor', actor: 'Pepe' }, ctx),
    ).toEqual({ ok: false, message: ACTOR_NOT_MEMBER })
  })

  it('rechaza el cambio fuera de preparación', () => {
    for (const phase of ['running', 'judging'] as const) {
      expect(applyChallengeCommand(view(phase), { command: 'actor', actor: 'Ana' }, ctx)).toEqual({
        ok: false,
        message: ACTOR_LOCKED,
      })
    }
  })

  it('rechaza el cambio en categorías individuales', () => {
    const individual = { individual: true, members: ['Ana'] }
    expect(
      applyChallengeCommand(view('preparation'), { command: 'actor', actor: 'Ana' }, individual),
    ).toEqual({ ok: false, message: ACTOR_INDIVIDUAL })
  })
})

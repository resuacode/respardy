import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildGame, play } from '../../domain/__fixtures__/builders'
import { save } from '../../store/persistence'
import { usePlayStore } from '../../store/playStore'
import { renderEditor, resetEditor, seed } from './testUtils'

const select = { type: 'selectCell', categoryId: 'c1', value: 100 } as const

describe('«Jugar» desde el editor', () => {
  beforeEach(() => resetEditor())

  it('con errores está deshabilitado', () => {
    seed(buildGame({ id: 'g1', title: '' }))
    renderEditor('/editor/g1')
    expect(screen.getByRole('button', { name: 'Jugar' })).toBeDisabled()
  })

  it('sin partida en curso abre #/jugar con la partida del editor (no el ejemplo)', async () => {
    seed(buildGame({ id: 'g1', title: 'Mi partida propia' }))
    renderEditor('/editor/g1')
    await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Mi partida propia' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Categoría c1' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' })).toBeInTheDocument()
  })

  it('desde la lista, «Jugar {título}» hace lo mismo', async () => {
    seed()
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Jugar Mi partida' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Mi partida' })).toBeInTheDocument()
  })

  describe('con una partida en curso', () => {
    const inProgress = (over = {}) => {
      const g = buildGame({ id: 'g1', title: 'Mi partida', ...over })
      save(g, play(g, [select, { type: 'markCorrect' }]))
      return g
    }

    it('la misma partida sin cambios se reanuda sin diálogo', async () => {
      seed(inProgress())
      renderEditor('/editor/g1')
      await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(screen.getByRole('listitem', { name: 'Equipo A: 100 puntos' })).toBeInTheDocument()
    })

    it('otra partida pide confirmación; cancelar no cambia nada', async () => {
      inProgress()
      seed(buildGame({ id: 'g2', title: 'Otra' }))
      renderEditor('/editor/g2')
      await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
      const dialog = screen.getByRole('alertdialog', { name: 'Hay una partida en curso' })
      await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(screen.getByRole('textbox', { name: 'Título' })).toBeInTheDocument()
      expect(usePlayStore.getState().game).toBeNull()
      expect(localStorage.getItem('respardy:play:v2')).toContain('"id":"g1"')
    })

    it('«Empezar partida nueva» descarta la anterior y juega la nueva', async () => {
      inProgress()
      seed(buildGame({ id: 'g2', title: 'Otra' }))
      renderEditor('/editor/g2')
      await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
      await userEvent.click(screen.getByRole('button', { name: 'Empezar partida nueva' }))
      expect(screen.getByRole('heading', { level: 1, name: 'Otra' })).toBeInTheDocument()
      expect(
        screen.getByRole('listitem', { name: 'Equipo A: 0 puntos, turno' }),
      ).toBeInTheDocument()
    })

    it('la misma partida editada también pide confirmación', async () => {
      inProgress()
      seed(buildGame({ id: 'g1', title: 'Mi partida editada' }))
      renderEditor('/editor/g1')
      await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
      expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    })

    it('una partida en curso sin jugadas o terminada se sustituye sin preguntar', async () => {
      const g = buildGame({ id: 'g1', title: 'Vieja' })
      save(g, play(g, []))
      seed(buildGame({ id: 'g2', title: 'Otra' }))
      renderEditor('/editor/g2')
      await userEvent.click(screen.getByRole('button', { name: 'Jugar' }))
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 1, name: 'Otra' })).toBeInTheDocument()
    })

    it('borrar el borrador no afecta a la partida en curso', async () => {
      inProgress()
      seed(buildGame({ id: 'g1', title: 'Mi partida' }))
      renderEditor()
      await userEvent.click(screen.getByRole('button', { name: 'Borrar Mi partida' }))
      await userEvent.click(
        within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
      )
      expect(localStorage.getItem('respardy:play:v2')).toContain('"id":"g1"')
    })
  })
})

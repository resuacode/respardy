import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { Controls } from './Controls'
import { ScoreAdjust } from './ScoreAdjust'

describe('Controls', () => {
  it('US2-3: Deshacer está deshabilitado si no hay nada que deshacer', () => {
    render(<Controls canUndo={false} onUndo={() => {}} onPassTurn={() => {}} />)
    expect(screen.getByRole('button', { name: 'Deshacer' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Pasar turno' })).toBeEnabled()
  })

  it('US2-2/4: los botones llaman a sus acciones', async () => {
    const onUndo = vi.fn()
    const onPassTurn = vi.fn()
    render(<Controls canUndo onUndo={onUndo} onPassTurn={onPassTurn} />)
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Pasar turno' }))
    expect(onUndo).toHaveBeenCalledOnce()
    expect(onPassTurn).toHaveBeenCalledOnce()
  })
})

describe('ScoreAdjust', () => {
  it('US2-5: envía el equipo elegido y la cantidad (negativa incluida)', async () => {
    const onAdjust = vi.fn()
    render(<ScoreAdjust game={buildGame()} onAdjust={onAdjust} />)
    const group = screen.getByRole('group', { name: 'Ajustar puntos' })
    expect(group).toBeInTheDocument()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Equipo' }), 'b')
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Puntos' }))
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Puntos' }), '-100')
    await userEvent.click(screen.getByRole('button', { name: 'Aplicar' }))
    expect(onAdjust).toHaveBeenCalledWith('b', -100)
  })
})

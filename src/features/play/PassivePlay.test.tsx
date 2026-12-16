import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PassivePlay } from './PassivePlay'

describe('PassivePlay (FR-015)', () => {
  it('muestra el título, el aviso y «Tomar el control», sin tablero ni controles', async () => {
    const onTakeover = vi.fn()
    render(<PassivePlay title="Mi partida" onTakeover={onTakeover} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Mi partida' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(
      'La partida ya está abierta en otra ventana',
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Pasar turno' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Tomar el control' }))
    expect(onTakeover).toHaveBeenCalledTimes(1)
  })
})

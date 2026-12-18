import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Whiteboard } from './Whiteboard'
import { drawStroke } from './testUtils'

const board = () => screen.getByRole('img', { name: 'Pizarra de dibujo' })
const lines = () => board().querySelectorAll('polyline')
const stroke = (n = 0) => [
  { x: 10 + n, y: 10 },
  { x: 50 + n, y: 60 },
  { x: 90 + n, y: 20 },
]

describe('Whiteboard (US5)', () => {
  it('en marcha, un trazo añade una polilínea que sigue al puntero', () => {
    render(<Whiteboard active />)
    expect(lines()).toHaveLength(0)
    drawStroke(board(), stroke())
    expect(lines()).toHaveLength(1)
    drawStroke(board(), stroke(100))
    expect(lines()).toHaveLength(2)
  })

  it('«Deshacer» quita el último trazo y «Borrar todo» los quita todos', async () => {
    render(<Whiteboard active />)
    drawStroke(board(), stroke())
    drawStroke(board(), stroke(100))
    await userEvent.click(screen.getByRole('button', { name: 'Deshacer trazo' }))
    expect(lines()).toHaveLength(1)
    drawStroke(board(), stroke(200))
    await userEvent.click(screen.getByRole('button', { name: 'Borrar todo' }))
    expect(lines()).toHaveLength(0)
  })

  it('inactiva (preparación o juicio) no se dibuja y los botones están deshabilitados', () => {
    const { rerender } = render(<Whiteboard active={false} />)
    drawStroke(board(), stroke())
    expect(lines()).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Deshacer trazo' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toBeDisabled()
    expect(board()).toHaveAttribute('aria-disabled', 'true')

    rerender(<Whiteboard active />)
    drawStroke(board(), stroke())
    expect(lines()).toHaveLength(1)
    rerender(<Whiteboard active={false} />)
    expect(lines()).toHaveLength(1) // el dibujo sigue visible, congelado
    drawStroke(board(), stroke(100))
    expect(lines()).toHaveLength(1)
  })

  it('un trazo cancelado conserva lo dibujado y el puntero no queda pegado', () => {
    render(<Whiteboard active />)
    fireEvent.pointerDown(board(), { clientX: 10, clientY: 10, pointerId: 1 })
    fireEvent.pointerMove(board(), { clientX: 20, clientY: 20, pointerId: 1 })
    fireEvent.pointerCancel(board(), { pointerId: 1 })
    fireEvent.pointerMove(board(), { clientX: 90, clientY: 90, pointerId: 1 })
    expect(lines()).toHaveLength(1)
    const points = lines()[0].getAttribute('points')!.trim().split(/\s+/)
    expect(points).toHaveLength(2)
  })

  it('explica cómo dibujar y los botones se alcanzan con el tabulador', async () => {
    render(<Whiteboard active />)
    expect(
      screen.getByText('Dibuja con el ratón, el dedo o un lápiz. Sin puntero, dibuja en papel.'),
    ).toBeInTheDocument()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Deshacer trazo' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Borrar todo' })).toHaveFocus()
  })
})

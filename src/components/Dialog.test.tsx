import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Dialog } from './Dialog'

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      {open && (
        <Dialog
          title="Mi diálogo"
          onClose={() => {
            onClose()
            setOpen(false)
          }}
        >
          <label>
            <input type="checkbox" /> Casilla
          </label>
          <input aria-label="Campo" />
          <button type="button">Último</button>
        </Dialog>
      )}
    </>
  )
}

describe('Dialog', () => {
  it('es un diálogo modal con nombre accesible y el foco dentro', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    const dialog = screen.getByRole('dialog', { name: 'Mi diálogo' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('checkbox', { name: 'Casilla' })).toHaveFocus()
  })

  it('Tab y Mayús+Tab son cíclicos entre casillas, campos y botones', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Abrir' }))
    await user.tab()
    expect(screen.getByRole('textbox', { name: 'Campo' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Último' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('checkbox', { name: 'Casilla' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Último' })).toHaveFocus()
  })

  it('Escape cierra y el foco vuelve al botón que lo abrió', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<Harness onClose={onClose} />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    await user.click(opener)
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })
})

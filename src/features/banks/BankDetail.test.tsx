import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import type { Bank } from '../../domain'
import { buildCategory, buildQuestion } from '../../domain/__fixtures__/builders'
import { BankDetail } from './BankDetail'

const bank: Bank = {
  schemaVersion: 1,
  id: 'b',
  title: 'Banco de prueba',
  categories: [
    buildCategory('geo', [100, 200], {
      name: 'Geografía',
      questions: [
        buildQuestion(100, { prompt: '¿Capital de Francia?', answer: 'RESPUESTA-SECRETA-1' }),
        buildQuestion(200, {
          type: 'choice',
          prompt: '¿Río más largo?',
          options: ['Ebro', 'OPCION-CORRECTA-X'],
          correctIndex: 1,
        } as never),
      ],
    }),
    buildCategory('ret', [100, 200], {
      name: 'Retos',
      questions: [
        buildQuestion(100, {
          type: 'challenge',
          kind: 'mime',
          prompt: 'Haz algo',
          secret: 'SECRETO-DEL-RETO',
        } as never),
        buildQuestion(200, {
          type: 'audio',
          prompt: 'Escucha',
          media: { kind: 'file', src: 'media/a.wav' },
        } as never),
      ],
    }),
  ],
}

function Harness() {
  const [selected, setSelected] = useState(new Set<string>())
  return <BankDetail bank={bank} selected={selected} onChange={setSelected} />
}

describe('BankDetail', () => {
  it('muestra un grupo por categoría con una casilla por pregunta (valor, tipo y enunciado)', () => {
    render(<Harness />)
    const geo = screen.getByRole('group', { name: 'Geografía' })
    expect(
      within(geo).getByRole('checkbox', { name: '100 · Abierta: ¿Capital de Francia?' }),
    ).toBeInTheDocument()
    expect(
      within(geo).getByRole('checkbox', { name: '200 · Opciones: ¿Río más largo?' }),
    ).toBeInTheDocument()
    const ret = screen.getByRole('group', { name: 'Retos' })
    expect(
      within(ret).getByRole('checkbox', { name: '100 · Reto: mímica: Haz algo' }),
    ).toBeInTheDocument()
    expect(within(ret).getByRole('checkbox', { name: '200 · Audio: Escucha' })).toBeInTheDocument()
  })

  it('nunca muestra respuestas, opciones ni secretos', () => {
    const { container } = render(<Harness />)
    const text = container.textContent ?? ''
    for (const secret of ['RESPUESTA-SECRETA-1', 'OPCION-CORRECTA-X', 'SECRETO-DEL-RETO', 'Ebro']) {
      expect(text).not.toContain(secret)
    }
  })

  it('«Seleccionar toda la categoría» marca todo y queda indeterminada con selección parcial', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const geo = screen.getByRole('group', { name: 'Geografía' })
    const all = within(geo).getByRole('checkbox', { name: 'Seleccionar toda la categoría' })
    await user.click(all)
    for (const box of within(geo).getAllByRole('checkbox')) expect(box).toBeChecked()
    await user.click(within(geo).getByRole('checkbox', { name: /^200 ·/ }))
    expect(all).not.toBeChecked()
    expect((all as HTMLInputElement).indeterminate).toBe(true)
    await user.click(all)
    expect(all).toBeChecked()
    await user.click(all)
    for (const box of within(geo).getAllByRole('checkbox')) expect(box).not.toBeChecked()
  })
})

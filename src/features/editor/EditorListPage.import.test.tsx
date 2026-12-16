import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildGame } from '../../domain/__fixtures__/builders'
import { loadDrafts } from '../../store/draftPersistence'
import { renderEditor, resetEditor, seed } from './testUtils'

const upload = (text: string) =>
  userEvent.upload(
    screen.getByLabelText('Archivo JSON'),
    new File([text], 'p.json', { type: 'application/json' }),
  )

describe('importar y exportar', () => {
  beforeEach(() => resetEditor())

  it('importa un archivo válido como partida nueva', async () => {
    renderEditor()
    await upload(JSON.stringify(buildGame({ id: 'ext', title: 'Importada' })))
    expect(await screen.findByRole('link', { name: 'Editar Importada' })).toBeInTheDocument()
    expect(loadDrafts().drafts.map((d) => d.game.id)).toStrictEqual(['ext'])
  })

  it('un archivo inválido muestra todos los errores y no añade nada', async () => {
    renderEditor()
    await upload(JSON.stringify({ ...buildGame(), title: '', teams: [] }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('No se ha podido importar')
    expect(alert).toHaveTextContent('Título')
    expect(alert.querySelectorAll('li').length).toBeGreaterThanOrEqual(2)
    expect(loadDrafts().drafts).toHaveLength(0)
  })

  it('un archivo que no es JSON se explica en español', async () => {
    renderEditor()
    await upload('{roto')
    expect(await screen.findByRole('alert')).toHaveTextContent('El archivo no es un JSON válido')
  })

  it('«Importar partida de muestra» añade la del ejemplo y se puede editar', async () => {
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Importar partida de muestra' }))
    expect(
      await screen.findByRole('link', { name: 'Editar Cumpleaños de Lucía' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jugar Cumpleaños de Lucía' })).toBeEnabled()
  })

  it('un id repetido se importa como copia con aviso', async () => {
    seed(buildGame({ id: 'ext', title: 'Original' }))
    renderEditor()
    await upload(JSON.stringify(buildGame({ id: 'ext', title: 'Original' })))
    expect(await screen.findAllByRole('link', { name: 'Editar Original' })).toHaveLength(2)
    expect(screen.getByRole('status')).toHaveTextContent(/copia/i)
    expect(loadDrafts().drafts).toHaveLength(2)
  })

  it('«Exportar» descarga el JSON de la partida, también con errores', async () => {
    seed(buildGame({ id: 'g2', title: 'Rota', teams: [] }))
    renderEditor()
    const create = vi.fn(() => 'blob:x')
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await userEvent.click(screen.getByRole('button', { name: 'Exportar Rota' }))
    const blob = (create.mock.calls[0] as unknown as [Blob])[0]
    expect(JSON.parse(await blob.text())).toMatchObject({ id: 'g2', teams: [] })
    click.mockRestore()
  })
})

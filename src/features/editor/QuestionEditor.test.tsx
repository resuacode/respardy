import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadDrafts } from '../../store/draftPersistence'
import { buildGame } from '../../domain/__fixtures__/builders'
import { renderEditor, resetEditor, seed } from './testUtils'

const question = () =>
  within(screen.getByRole('group', { name: 'Categoría 1' })).getByRole('group', {
    name: 'Pregunta de 100',
  })
const saved = () =>
  loadDrafts().drafts[0].game.categories[0].questions[0] as Record<string, unknown>

async function setType(label: string) {
  await userEvent.selectOptions(within(question()).getByRole('combobox', { name: 'Tipo' }), label)
}

describe('QuestionEditor: un formulario por tipo', () => {
  beforeEach(() => {
    resetEditor()
    seed(buildGame({ id: 'g1', title: 'Mi partida' }))
    renderEditor('/editor/g1')
  })

  it('abierta: enunciado, respuesta y tiempo', () => {
    const q = within(question())
    expect(q.getByRole('textbox', { name: 'Enunciado' })).toBeInTheDocument()
    expect(q.getByRole('textbox', { name: 'Respuesta' })).toHaveValue('Respuesta')
    expect(q.getByRole('spinbutton', { name: 'Tiempo (s)' })).toHaveValue(null)
    expect(q.queryByRole('group', { name: 'Opciones' })).not.toBeInTheDocument()
  })

  it('el tiempo propio es opcional: vacío = sin clave', async () => {
    const q = within(question())
    await userEvent.type(q.getByRole('spinbutton', { name: 'Tiempo (s)' }), '45')
    expect(saved().timeLimit).toBe(45)
    await userEvent.clear(q.getByRole('spinbutton', { name: 'Tiempo (s)' }))
    expect(saved()).not.toHaveProperty('timeLimit')
  })

  it('opciones: de 2 a 6, una correcta', async () => {
    await setType('Opciones')
    const q = within(question())
    expect(q.getByRole('textbox', { name: 'Opción 2' })).toBeInTheDocument()
    expect(q.getByRole('radio', { name: 'Correcta: opción 1' })).toBeChecked()
    expect(q.getByRole('button', { name: 'Quitar opción 1' })).toBeDisabled()
    for (let i = 0; i < 4; i++)
      await userEvent.click(q.getByRole('button', { name: 'Añadir opción' }))
    expect(q.getByRole('textbox', { name: 'Opción 6' })).toBeInTheDocument()
    expect(q.getByRole('button', { name: 'Añadir opción' })).toBeDisabled()
    await userEvent.type(q.getByRole('textbox', { name: 'Opción 3' }), 'Tres')
    await userEvent.click(q.getByRole('radio', { name: 'Correcta: opción 3' }))
    expect(saved()).toMatchObject({ correctIndex: 2 })
    await userEvent.click(q.getByRole('button', { name: 'Quitar opción 1' }))
    expect(saved()).toMatchObject({ correctIndex: 1 })
    expect((saved().options as string[])[1]).toBe('Tres')
  })

  it('cambiar de tipo conserva enunciado, respuesta y tiempo', async () => {
    await userEvent.type(within(question()).getByRole('spinbutton', { name: 'Tiempo (s)' }), '20')
    await setType('Imagen')
    const q = within(question())
    expect(q.getByRole('textbox', { name: 'Enunciado' })).toHaveValue('Pregunta de 100')
    expect(q.getByRole('textbox', { name: 'Respuesta' })).toHaveValue('Respuesta')
    expect(q.getByRole('spinbutton', { name: 'Tiempo (s)' })).toHaveValue(20)
    expect(q.getByRole('textbox', { name: 'Archivo o URL de la imagen' })).toBeInTheDocument()
    await userEvent.type(
      q.getByRole('textbox', { name: 'Archivo o URL de la imagen' }),
      'media/a.png',
    )
    expect(saved()).toMatchObject({ type: 'image', src: 'media/a.png' })
    await setType('Abierta')
    expect(saved()).not.toHaveProperty('src')
  })

  it('reto: tipo de reto y secreto, sin dinámica', async () => {
    await setType('Reto')
    const q = within(question())
    await userEvent.selectOptions(q.getByRole('combobox', { name: 'Tipo de reto' }), 'Dibujo')
    await userEvent.type(q.getByRole('textbox', { name: 'Secreto' }), 'Paraguas')
    expect(saved()).toMatchObject({ type: 'challenge', kind: 'drawing', secret: 'Paraguas' })
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })

  it('vídeo: origen, inicio y fin; sin reproductor', async () => {
    await setType('Vídeo')
    const q = within(question())
    expect(q.getByRole('combobox', { name: 'Origen' })).toHaveValue('youtube')
    await userEvent.type(q.getByRole('textbox', { name: 'ID de vídeo de YouTube' }), 'dQw4w9WgXcQ')
    const start = q.getByRole('spinbutton', { name: 'Inicio (s)' })
    await userEvent.clear(start)
    await userEvent.type(start, '5')
    expect(saved()).toMatchObject({
      type: 'video',
      media: { kind: 'youtube', videoId: 'dQw4w9WgXcQ', start: 5, end: 30 },
    })
    await userEvent.selectOptions(q.getByRole('combobox', { name: 'Origen' }), 'Archivo o URL')
    await userEvent.type(q.getByRole('textbox', { name: 'Archivo o URL' }), 'media/v.mp4')
    expect(saved()).toMatchObject({
      media: { kind: 'file', src: 'media/v.mp4', start: 5, end: 30 },
    })
    expect(document.querySelector('video, audio, iframe')).toBeNull()
  })

  it('audio: pasos de revelado y errores del fragmento junto a su campo', async () => {
    await setType('Audio')
    const q = within(question())
    await userEvent.type(q.getByRole('textbox', { name: 'ID de vídeo de YouTube' }), 'dQw4w9WgXcQ')
    await userEvent.type(
      q.getByRole('textbox', { name: 'Pasos de revelado (s, separados por comas)' }),
      '10, 20',
    )
    expect(saved()).toMatchObject({ revealSteps: [10, 20] })
    const end = q.getByRole('spinbutton', { name: 'Fin (s)' })
    await userEvent.clear(end)
    await userEvent.type(end, '0')
    expect(end).toBeInvalid()
  })
})

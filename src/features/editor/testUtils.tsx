import { render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Game } from '../../domain'
import { buildGame } from '../../domain/__fixtures__/builders'
import { saveDrafts } from '../../store/draftPersistence'
import { useDraftStore } from '../../store/draftStore'
import { usePlayStore } from '../../store/playStore'
import { PlayPage } from '../play/PlayPage'
import { EditorListPage } from './EditorListPage'
import { EditorPage } from './EditorPage'

export function resetEditor() {
  localStorage.clear()
  useDraftStore.setState({
    loaded: false,
    drafts: [],
    loadProblem: null,
    saveFailed: false,
    importErrors: [],
    notice: null,
  })
  usePlayStore.setState({ game: null, state: null, loadErrors: [], notice: null, error: null })
}

/** Añade un borrador (válido por defecto) al store y al almacenamiento. */
export function seed(game: Game = buildGame({ id: 'g1', title: 'Mi partida' })): Game {
  const drafts = [...useDraftStore.getState().drafts, { game, createdAt: 1, updatedAt: 1 }]
  useDraftStore.setState({ drafts })
  saveDrafts(drafts)
  return game
}

export function renderEditor(route = '/editor') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="/editor" element={<EditorListPage />} />
        <Route path="/editor/:id" element={<EditorPage />} />
        <Route path="/jugar" element={<PlayPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

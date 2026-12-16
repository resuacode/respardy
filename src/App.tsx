import { Route, Routes } from 'react-router-dom'
import { HomePage } from './features/home/HomePage.tsx'
import { EditorListPage } from './features/editor/EditorListPage.tsx'
import { EditorPage } from './features/editor/EditorPage.tsx'
import { PresenterPage } from './features/presenter/PresenterPage.tsx'
import { PlayPage } from './features/play/PlayPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/editor" element={<EditorListPage />} />
      <Route path="/editor/:id" element={<EditorPage />} />
      <Route path="/jugar" element={<PlayPage />} />
      <Route path="/presentador" element={<PresenterPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

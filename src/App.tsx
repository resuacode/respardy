import { Route, Routes } from 'react-router-dom'
import { HomePage } from './features/home/HomePage.tsx'
import { PlayPage } from './features/play/PlayPage.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/jugar" element={<PlayPage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

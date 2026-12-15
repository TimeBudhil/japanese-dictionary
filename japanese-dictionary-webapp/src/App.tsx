import { Route, Routes } from 'react-router-dom'
import { KanjiPage } from './pages/KanjiPage'
import { SearchPage } from './pages/SearchPage'
import { strings } from './strings'

export function App() {
  return (
    <main>
      <h1>{strings.appTitle}</h1>
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/kanji/:char" element={<KanjiPage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Routes>
    </main>
  )
}

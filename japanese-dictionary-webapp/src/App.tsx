import { Route, Routes } from 'react-router-dom'
import { NamePage } from './pages/NamePage'
import { SearchPage } from './pages/SearchPage'
import { SentencePage } from './pages/SentencePage'
import { WordPage } from './pages/WordPage'
import { strings } from './strings'

export function App() {
  return (
    <main>
      <h1>{strings.appTitle}</h1>
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/sentence/:id" element={<SentencePage />} />
        <Route path="/word/:id" element={<WordPage />} />
        <Route path="/name/:id" element={<NamePage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Routes>
    </main>
  )
}

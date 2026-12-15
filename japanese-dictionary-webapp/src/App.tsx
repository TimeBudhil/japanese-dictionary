import { Route, Routes } from 'react-router-dom'
import { SearchPage } from './pages/SearchPage'
import { WordPage } from './pages/WordPage'
import { strings } from './strings'

export function App() {
  return (
    <main>
      <h1>{strings.appTitle}</h1>
      <Routes>
        <Route path="/" element={<SearchPage />} />
        <Route path="/word/:id" element={<WordPage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Routes>
    </main>
  )
}

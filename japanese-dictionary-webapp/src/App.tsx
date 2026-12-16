import { Route, Routes } from 'react-router-dom'
import { KanjiPage } from './pages/KanjiPage'
import { NamePage } from './pages/NamePage'
import { SearchPage } from './pages/SearchPage'
import { SentencePage } from './pages/SentencePage'
import { WordPage } from './pages/WordPage'
import { WordOfTheDay } from './pages/WordOfTheDay'
import { ThemeToggle } from './ThemeToggle'
import { strings } from './strings'

export function App() {
  return (
    <main>
      <h1>{strings.appTitle}</h1>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <SearchPage />
              <WordOfTheDay />
            </>
          }
        />
        <Route path="/sentence/:id" element={<SentencePage />} />
        <Route path="/kanji/:char" element={<KanjiPage />} />
        <Route path="/word/:id" element={<WordPage />} />
        <Route path="/name/:id" element={<NamePage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Routes>
      <ThemeToggle />
    </main>
  )
}

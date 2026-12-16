import { Route, Routes } from 'react-router-dom'
import { KanjiPage } from './pages/KanjiPage'
import { ListsPage } from './pages/ListsPage'
import { Layout } from './pages/Layout'
import { NamePage } from './pages/NamePage'
import { SearchPage } from './pages/SearchPage'
import { SentencePage } from './pages/SentencePage'
import { WordPage } from './pages/WordPage'
import { WordOfTheDay } from './pages/WordOfTheDay'
import { strings } from './strings'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<WordOfTheDay />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="sentence/:id" element={<SentencePage />} />
        <Route path="kanji/:char" element={<KanjiPage />} />
        <Route path="word/:id" element={<WordPage />} />
        <Route path="name/:id" element={<NamePage />} />
        <Route path="lists" element={<ListsPage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Route>
    </Routes>
  )
}

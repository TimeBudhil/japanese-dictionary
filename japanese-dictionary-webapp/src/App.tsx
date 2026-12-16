import { useEffect } from 'react'
import { Route, Routes } from 'react-router-dom'
import { noteFirstUse, requestPersistence } from './backupSafeguards'
import { HistoryPage } from './pages/HistoryPage'
import { KanjiPage } from './pages/KanjiPage'
import { ListPage } from './pages/ListPage'
import { ListsPage } from './pages/ListsPage'
import { Layout } from './pages/Layout'
import { AboutPage } from './pages/AboutPage'
import { NamePage } from './pages/NamePage'
import { PremadeCatalogue } from './pages/PremadeCatalogue'
import { PremadeListPage } from './pages/PremadeListPage'
import { SearchPage } from './pages/SearchPage'
import { SentencePage } from './pages/SentencePage'
import { WordPage } from './pages/WordPage'
import { WordOfTheDay } from './pages/WordOfTheDay'
import { strings } from './strings'

export function App() {
  useEffect(() => {
    noteFirstUse()
    void requestPersistence()
  }, [])
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<WordOfTheDay />} />
        <Route path="premade" element={<PremadeCatalogue />} />
        <Route path="premade/:slug" element={<PremadeListPage />} />
        <Route path="history" element={<HistoryPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="sentence/:id" element={<SentencePage />} />
        <Route path="kanji/:char" element={<KanjiPage />} />
        <Route path="word/:id" element={<WordPage />} />
        <Route path="name/:id" element={<NamePage />} />
        <Route path="lists" element={<ListsPage />} />
        <Route path="lists/:id" element={<ListPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<p>{strings.notFound}</p>} />
      </Route>
    </Routes>
  )
}

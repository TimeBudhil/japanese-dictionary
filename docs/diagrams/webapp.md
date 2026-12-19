# Webapp — component diagram

The webapp (`japanese-dictionary-webapp/`) is a temporary, local-only Vite + React + TypeScript single-page app for trying every feature of the services API. `main.tsx` mounts `App` inside a `BrowserRouter`; `App` declares the routes, all rendered inside a shared `Layout` (search box, tool popovers, theme and palette controls). Route pages read the dictionary through one fetch-based API client (`api.ts`, base URL from `config.ts` / `VITE_API_BASE`, default `http://localhost:8080`). Personal data stays on the device: saved lists live in IndexedDB (via `idb`), while search history, export-field choices, theme, palette and backup reminders use `localStorage`. Kanji drawing recognition runs in the browser with a vendored KanjiCanvas library.

```mermaid
flowchart LR
    user(["Learner<br/>[Person]<br/>Searches, reads entries, keeps lists"])

    subgraph webapp["Webapp [Container: Vite + React + TypeScript SPA]"]
        direction TB
        shell["App shell and routing<br/>[main.tsx, App.tsx, Layout]<br/>Mounts router, route table, search bar, nav"]
        search["Search<br/>[SearchPage, useSearchColumns, searchQuery]<br/>Query parsing, filters, result columns"]
        detail["Entry detail pages<br/>[WordPage, KanjiPage, NamePage, SentencePage]<br/>Show one entry and its related data"]
        home["Home and premade lists<br/>[WordOfTheDay, PremadeCatalogue, PremadeListPage]<br/>Word of the day, curated lists"]
        input["Input tools<br/>[DrawingPad, RadicalPicker, useRadicalSearch]<br/>Draw or pick radicals to find a kanji"]
        kc["KanjiCanvas recogniser<br/>[vendor/kanjicanvas]<br/>In-browser handwriting recognition"]
        furi["Result rows and furigana<br/>[ResultRows, Furigana, useBreakdown]<br/>Entry rows, ruby text, sentence breakdown"]
        lists["My lists UI<br/>[ListsPage, ListPage, AddToList, BackupPanel]<br/>Manage lists, import, export, backup"]
        listlogic["List logic<br/>[lists/entries, importMatch, importCheck, backup]<br/>Import matching, export fields, backup file"]
        store["List store<br/>[lists/store.ts, idb]<br/>Device lists in IndexedDB"]
        prefs["Device preferences<br/>[searchHistory, ThemeToggle, Palette, backupSafeguards]<br/>History, theme, palette, backup reminder"]
        api["API client<br/>[api.ts, config.ts]<br/>Typed fetch calls to services"]
        strs["UI strings<br/>[strings.ts]<br/>All UI text in one place"]
    end

    backend["Services API<br/>[External: japanese-dictionary-services]<br/>Search, entries, parse, lists, import and export"]
    browser[("Browser storage<br/>[IndexedDB, localStorage]<br/>On-device data")]

    user -->|"uses"| shell
    shell -->|"routes to"| search
    shell -->|"routes to"| detail
    shell -->|"routes to"| home
    shell -->|"routes to"| lists
    shell -->|"hosts"| input
    shell -->|"records searches"| prefs
    input -->|"loads on first use"| kc
    search -->|"renders hits"| furi
    detail -->|"renders rows"| furi
    search -->|"search, parse"| api
    detail -->|"get entry"| api
    home -->|"catalogue, word of the day"| api
    input -->|"radical lookups"| api
    furi -->|"furigana, sentences"| api
    lists -->|"read and write lists"| listlogic
    listlogic -->|"persist"| store
    listlogic -->|"match, describe, export"| api
    store -->|"reads and writes"| browser
    prefs -->|"reads and writes"| browser
    api -->|"HTTP /api/v1 JSON"| backend
    strs -.->|"text used by all UI"| shell
```

| Component | Key files / folders | Responsibility |
|---|---|---|
| App shell and routing | `src/main.tsx`, `src/App.tsx`, `src/pages/Layout.tsx` | Mounts React under `BrowserRouter`; route table (`/`, `search`, `word/:id`, `kanji/:char`, `name/:id`, `sentence/:id`, `premade`, `lists`, `history`, `about`); shared search bar and navigation; calls `noteFirstUse` and `requestPersistence` at start. |
| Search | `src/pages/SearchPage.tsx`, `SearchFilters.tsx`, `TypeChips.tsx`, `useSearchColumns.ts`, `src/searchQuery.ts` | Turns the URL and search box into query parameters, runs `search`, shows results by type. |
| Entry detail pages | `src/pages/WordPage.tsx`, `KanjiPage.tsx`, `NamePage.tsx`, `SentencePage.tsx`, `ReadingColumn.tsx` | One page per entry type, loading the entry and related data (for example words using a kanji, sentences for a word). |
| Home and premade lists | `src/pages/WordOfTheDay.tsx`, `PremadeCatalogue.tsx`, `PremadeListPage.tsx` | Home page word of the day; catalogue and paged view of server-provided lists. |
| Input tools | `src/pages/DrawingPad.tsx`, `RadicalPicker.tsx`, `useRadicalSearch.ts`, `ToolPopover.tsx`, `src/radicalForms.ts` | Draw a kanji or pick radicals from the search bar; candidates are inserted into the query. |
| KanjiCanvas recogniser | `src/kanjicanvas.ts`, `src/vendor/kanjicanvas/` | Lazy-loads the vendored recogniser and its reference patterns; recognition runs in the browser. |
| Result rows and furigana | `src/pages/ResultRows.tsx`, `Furigana.tsx`, `useBreakdown.ts` | Entry rows, ruby furigana, and sentence breakdown via the parse endpoint. |
| My lists UI | `src/pages/ListsPage.tsx`, `ListPage.tsx`, `AddToList.tsx`, `BackupPanel.tsx` | Create, view and edit device lists; import and export; backup and restore. |
| List logic | `src/lists/entries.ts`, `importMatch.ts`, `importCheck.ts`, `exportFields.ts`, `backup.ts` | Entry kinds and labels, matching imported rows to entries, size checks, export field choices, backup file build and validation. |
| List store | `src/lists/store.ts` | IndexedDB persistence (`idb`) of lists, with list and entry limits. |
| Device preferences | `src/searchHistory.ts`, `ThemeToggle.tsx`, `Palette.tsx`, `palettes.ts`, `backupSafeguards.ts` | Search history, light/dark theme, palette choice, storage persistence request, backup reminder. |
| API client | `src/api.ts`, `src/config.ts` | All `fetch` calls to `/api/v1/*` and their types; base URL from `VITE_API_BASE`. |
| UI strings | `src/strings.ts` | Every UI string (enforced by lint, N4.5). |

## Sources

- `japanese-dictionary-webapp/CLAUDE.md` (code rules, API base, stack)
- `japanese-dictionary-webapp/package.json` (react, react-router-dom, idb, vite)
- `japanese-dictionary-webapp/vite.config.ts` (dev server on port 5173; no proxy configured)
- `japanese-dictionary-webapp/.env.example` (`VITE_API_BASE`)
- `japanese-dictionary-webapp/src/main.tsx`, `src/App.tsx`, `src/config.ts`, `src/api.ts`
- `japanese-dictionary-webapp/src/pages/Layout.tsx`, `DrawingPad.tsx`, `ListPage.tsx`, `SearchPage.tsx`
- `japanese-dictionary-webapp/src/lists/*.ts`, `src/searchHistory.ts`, `src/kanjicanvas.ts`, `src/backupSafeguards.ts`, `src/palettes.ts`

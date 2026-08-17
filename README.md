# Criminal Board

**A spatial case file.** Pin evidence to an infinite wall, join it with labelled string, and read the whole investigation from across the room — without clicking a thing.

🔗 **[Open the live board →](https://yasirsarfaraz.github.io/criminalboard/)**

It opens on a worked case: **Watergate, 1972–74**. Thirty entities, forty-two links, real archival photographs, and every claim carrying its source.

![The Watergate case on the board — thirty cards joined by colour-coded, labelled string, with a key naming every relationship type](docs/preview-board.png)

---

## Why this exists

Most graph tools tell you *that* things are connected. Very few tell you **what is going on**.

A board covered in coloured lines and unlabelled dots is a diagram. An investigation needs three things a diagram doesn't have:

| | |
|---|---|
| **Facts you can read** | The card carries the finding — name, what it is, when — printed on it. Not hidden behind a click. |
| **Provenance** | Every claim records *where it came from* and *how sure you are*. A board that asserts "the phone pinged near the docks" with nothing behind it is a rumour with good typography. |
| **Direction** | Which way does *causes* point? Which account contradicts which? Arrows and labels, always visible. |

That's the whole design brief. Everything below follows from it.

---

## What you can do with it

**Police and investigative work** — link analysis for a live case. People, organisations, places, events, documents. Who contradicts whom, what the money did, and which threads are still open.

**Journalism** — trace ownership through shell companies, or build the timeline of a story and see where the sourcing is thin.

**Legal and compliance** — map a matter's parties, exhibits and dependencies, with citations attached to each assertion.

**Research and study** — it isn't locked to crime. The same board handles a literature review, a system architecture, a historical event, or a product post-mortem. You decide what the cards and the string mean.

---

## How it works

### The wall

Every entity is a **card**: a photograph, a printed label, and a provenance strip along the bottom.

```
┌────────────────────────┐
│  PERSON            ②   │   type stamp · chronology number
│                        │
│      [photograph]      │
│                        │
├────────────────────────┤
│  Richard Nixon         │   the name — holds a readable size at any zoom
│  37th President.       │   what it is, in one line
│  Resigned 9 Aug 1974.  │
├────────────────────────┤
│  ●●●  3 sources  1974  │   confidence · citations · date
└────────────────────────┘
```

Cards always turn to face you. The board is laid out **flat**, like a real evidence wall — depth would only make some cards tiny and others enormous without telling you anything.

![A selected card beside the detail panel, showing three sourced facts with clickable citations, eight linked entities and an audit trail](docs/preview-card.png)

Select a card and the panel on the right shows the same record in full: each fact with its citation, every entity it links to and in which direction, and who put it there.

### Confidence is the point

Three states, visible everywhere — on the card, on the string, in the panel:

| Mark | Line | Meaning |
|---|---|---|
| `●●●` | thick, solid | **Evidenced** — corroborated by more than one source |
| `●●○` | thin, solid | **Established** — a single source |
| `○○○` | dashed | **Unverified** — a claim, an allegation, a hunch |

This does real work. On the Watergate board, Rose Mary Woods's account of erasing the tape by reaching for the telephone sits at `○○○`, right beside the expert panel's finding of "at least five separate erasures" at `●●●`. You can see the disagreement without reading a word.

### Connecting things

Three ways, because a precise drag is the wrong thing to demand of someone thinking about a case:

- **Shift + drag** anywhere on a card — the whole card is the handle
- **Select a card, press `C`**, then click the target — no dragging at all
- **Drag the ⊙ handle** that appears on hover

Drop, and you pick what the relationship *means*: contradicts, causes, located at, created by, contains, knows, leads to, and more. Each gets its own colour and line style, explained by the always-visible key.

### Reading the case

- **Select any two cards** → it traces the shortest chain between them and dims everything else. "How is this witness connected to that company?" is two clicks.
- **Select one** → its neighbours brighten, the rest recede.
- **Dated cards are numbered** in chronological order, so the sequence is legible off the wall.
- **The rail** lists every entity grouped by type, searchable, flagged `KEY` / `LEAD` / `MISSING`.
- **`F`** flies to a card's network. **`Space`** frames everything. **`⌘K`** searches titles, types, tags and descriptions.

### The assistant

Describe a case in plain language and it drafts the board.

> *"On 12 March 2024 Marcus Reyes withdrew £48,000 in cash from Northgate Savings and drove to the Halcyon Freight depot in Bristol. CCTV shows him meeting Elena Vasquez, who runs Halcyon Freight. Two days later a container booked under her name left Avonmouth Docks. Reyes denies knowing Vasquez."*

→ Marcus Reyes and Elena Vasquez (Person), Northgate Savings and Halcyon Freight (Organisation), Bristol and Avonmouth Docks (Location), Payment — £48,000 (Event), nine links including the *contradicts* between Reyes and Vasquez, and an open question it couldn't answer.

It reads "Reyes" and "Vasquez" in the last sentence as the people already named in full, rather than standing up two more cards — and it doesn't invent an entity for "CCTV".

![The assistant panel: a pasted paragraph turned into seventeen checkable proposals — seven entities typed as Person, Organization, Location and Event, plus the links between them, each marked unverified](docs/preview-assistant.png)

**It proposes; it never writes.** Everything lands in a reviewable block, itemised and individually checkable. Nothing reaches the case until you accept it, accepted items are attributed to *Assistant* in the audit trail, and they start at **unverified** confidence until a human sources them.

A tool that quietly inserts inferred links into an investigation manufactures evidence. A board where you can't tell a detective's finding from a machine's guess is worse than no board.

**It runs entirely in your browser** — a rule-based extractor, no API key, no network, no case data leaving the machine. It sits behind an `EntityExtractor` interface, so swapping in a language model later changes one file and nothing downstream.

---

## Running it locally

```bash
git clone https://github.com/YasirSarfaraz/criminalboard.git
cd criminalboard
npm install
npm run dev
```

Open <http://localhost:5173>. No database, no Docker, no environment variables.

```bash
npm run build       # typecheck + production build
npm run typecheck   # types only
npm run preview     # serve the production build
```

Requires Node 20 or newer.

### Where your work lives

In **IndexedDB, in your browser**. Nothing is uploaded anywhere. Refresh and it's still there; clear site data and it's gone. Multiple cases live side by side as separate workspaces.

---

## Keyboard

| | |
|---|---|
| `N` | New card |
| `C` | Connect the selected card to another |
| `⌘K` | Search |
| `F` | Focus the selection's network |
| `Space` | Frame the whole board |
| `⌘D` | Duplicate |
| `Delete` | Delete |
| `⌘Z` / `⌘⇧Z` | Undo / redo |
| `⌘A` | Select all |
| `Esc` | Step back out |
| `?` | Everything else |

Drag to orbit · right-drag to pan · scroll to zoom · **Alt + drag** moves a card in depth.

---

## Architecture

The rule that holds it together: **the 3D layer never owns application state.** `scene/` reads from the stores and emits intents. `core/` is pure TypeScript — no React, no three.js.

```
src/
  core/     types · node types · relationship styling · graph algorithms
            force layout · search
  data/     WorkspaceRepository interface · IndexedDB adapter
            factories · the Watergate case · generated imagery
  store/    zustand stores (graph + session) · selectors · autosave
  scene/    React Three Fiber — presentation only
  ui/       2D overlay (Tailwind)
  ai/       provider interfaces + the local extractor
```

Two stores, deliberately. `useGraphStore` holds the document and is undoable and persisted. `useSessionStore` holds selection, hover and menus — never persisted, never undoable, so undo doesn't replay a hover and the scene can watch hover without re-rendering on every graph change.

### The data model

```ts
Workspace
  ├── nodes:       Record<id, VoidNode>
  │                  type, title, description, position, tags, date,
  │                  facts[], flags[], audit[], addedBy
  ├── connections: Record<id, Connection>
  │                  source, target, relationshipType, label,
  │                  strength, sources[], addedBy
  └── groups:      Record<id, NodeGroup>

SourcedFact { text, sources: [{ label, url }], confidence, addedBy, addedAt }
```

`sources` and `audit` are what separate this from a mind map. Every assertion knows where it came from and who put it there.

### Swapping in a server

Persistence sits behind one interface:

```ts
interface WorkspaceRepository {
  list():   Promise<WorkspaceSummary[]>
  get(id):  Promise<Workspace | undefined>
  save(ws): Promise<void>
  remove(id): Promise<void>
  getActiveId(): Promise<string | undefined>
  setActiveId(id): Promise<void>
  getMeta<T>(key): Promise<T | undefined>
  setMeta<T>(key, value): Promise<void>
}
```

Every method is async on purpose, even in the local implementation, so an HTTP adapter is a drop-in rather than a refactor. One line changes in the store; the UI and the 3D scene are untouched.

---

## About the example case

**Watergate** was chosen deliberately. Every fact on the board is a matter of public record — Senate Watergate Committee testimony, the tape transcripts, *United States v. Nixon*, and the convictions that followed. Everyone named was convicted, pardoned, or has been dead for decades. Nothing on it alleges anything a court did not already establish.

That's the bar for putting real names on an evidence board.

**Photographs** are public-domain United States federal works — official White House and NARA portraits, served from Wikimedia Commons. Where no public-domain photograph exists, the card falls back to a generated personnel file rather than an invented face: putting a fabricated likeness of a real person on a case board is worse than showing no picture at all.

**Citations link out.** Each one opens the underlying record — the ruling, the transcript, the archive. A source you can't check is only marginally better than no source.

You can delete the case and start your own at any time, or run several side by side.

---

## Built with

React 19 · TypeScript 7 · Vite 8 · three.js · React Three Fiber · drei · Zustand (+ zundo, immer) · Tailwind 4 · Fuse.js · IndexedDB

---

## Not in this version

- **Timeline and Table views** are designed but not built. A timeline answers "what order did this happen in" far better than a graph ever will.
- **Collaboration and authentication** — the repository seam and the flat, serialisable data model are the groundwork.
- **File uploads** — cards take image URLs, not blobs.

---

## Licence

MIT. The Watergate material is public record; the photographs are public-domain US federal works.

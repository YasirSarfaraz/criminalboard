import { create } from 'zustand'
import type { Vec3 } from '@/core/types'

/**
 * Ephemeral interface state. Never persisted, never undoable.
 *
 * Keeping this separate from the graph store is what lets `NodeMesh`
 * subscribe to hover without re-rendering when an unrelated node moves.
 */

export interface DraftConnection {
  sourceId: string
  /** World-space cursor position while dragging. */
  cursor: Vec3
  /** Set when the pointer is over a legal drop target. */
  targetId: string | null
}

/** A pending connection awaiting a relationship choice from the user. */
export interface PendingConnection {
  sourceId: string
  targetId: string
  /** Screen coordinates for the picker popover. */
  screen: { x: number; y: number }
}

export interface ContextMenuState {
  x: number
  y: number
  /** Null means the menu was opened on empty space. */
  nodeId: string | null
  /** Set when the menu was opened on a connection rather than a node. */
  connectionId?: string | null
  /** Where in the world the click landed — new nodes spawn here. */
  world: Vec3
}

/** A request for the camera rig to fly somewhere. Consumed once, then cleared. */
export interface CameraCommand {
  target: Vec3
  /** Desired distance from target. Omit to keep the current distance. */
  distance?: number
  /** Monotonic — lets the rig detect a repeat request to the same place. */
  token: number
}

export type Overlay = 'none' | 'search' | 'shortcuts' | 'workspaces'

/** Which pane of the right panel is showing. */
export type RightTab = 'detail' | 'assistant'

/** A single thing the assistant wants to add, awaiting a human decision. */
export interface ProposedItem {
  key: string
  kind: 'node' | 'link' | 'question'
  label: string
  meta: string
  accepted: boolean
  payload: unknown
}

export interface AssistantMessage {
  id: string
  role: 'you' | 'assistant'
  text: string
  items?: ProposedItem[]
  /** Set once the batch has been accepted or dismissed. */
  resolved?: boolean
}

/**
 * Where a new node should appear: a point in front of the camera, kept current
 * by the camera rig every frame.
 *
 * Deliberately a plain mutable object rather than store state. The camera moves
 * constantly, and putting this in the store would re-render every subscriber
 * sixty times a second to serve a value that is only ever read at the moment
 * the user creates something.
 */
export const cameraAnchor: { position: Vec3 } = { position: [0, 0, 0] }

interface SessionState {
  selectedIds: string[]
  /** A connection can be selected in its own right — it is evidence too. */
  selectedConnectionId: string | null
  hoveredId: string | null
  /** Node currently being dragged, if any. Suppresses orbit controls. */
  draggingId: string | null
  draft: DraftConnection | null
  pending: PendingConnection | null
  /**
   * Click-to-connect. Holds the source node while the user picks a target.
   * A no-drag path to the same result, because a precise drag is the wrong
   * thing to require of someone thinking about a case rather than a gesture.
   */
  connectFrom: string | null
  contextMenu: ContextMenuState | null
  overlay: Overlay
  inspectorOpen: boolean
  focusedId: string | null
  addMenuAt: { screen: { x: number; y: number }; world: Vec3 } | null
  camera: CameraCommand | null
  /** Node id highlighted by a search hover, for a brief pulse in the scene. */
  highlightedId: string | null
  showOnboarding: boolean
  rightTab: RightTab
  thread: AssistantMessage[]
  thinking: boolean

  /** Trace the chain between two selected nodes. On by default. */
  pathEnabled: boolean
  /** Node types hidden from the board. Empty means everything is shown. */
  hiddenTypes: string[]

  select: (id: string | null, additive?: boolean) => void
  selectConnection: (id: string | null) => void
  selectMany: (ids: string[]) => void
  clearSelection: () => void
  setHovered: (id: string | null) => void
  setDragging: (id: string | null) => void

  startDraft: (sourceId: string, cursor: Vec3) => void
  updateDraft: (cursor: Vec3, targetId: string | null) => void
  cancelDraft: () => void
  commitDraft: (screen: { x: number; y: number }) => void
  clearPending: () => void
  beginConnect: (sourceId: string) => void
  cancelConnect: () => void
  completeConnect: (
    targetId: string,
    screen: { x: number; y: number },
  ) => void

  openContextMenu: (state: ContextMenuState) => void
  closeContextMenu: () => void
  setOverlay: (overlay: Overlay) => void
  setInspectorOpen: (open: boolean) => void
  setFocused: (id: string | null) => void
  openAddMenu: (
    at: { screen: { x: number; y: number }; world: Vec3 } | null,
  ) => void
  flyTo: (target: Vec3, distance?: number) => void
  consumeCamera: () => void
  highlight: (id: string | null) => void
  dismissOnboarding: () => void
  setRightTab: (tab: RightTab) => void
  pushMessage: (message: AssistantMessage) => void
  setThinking: (thinking: boolean) => void
  toggleProposed: (messageId: string, key: string) => void
  resolveMessage: (messageId: string) => void
  setPathEnabled: (enabled: boolean) => void
  toggleType: (type: string) => void
  showAllTypes: () => void
}

let cameraToken = 0

export const useSessionStore = create<SessionState>()((set, get) => ({
  selectedIds: [],
  selectedConnectionId: null,
  hoveredId: null,
  draggingId: null,
  draft: null,
  pending: null,
  connectFrom: null,
  contextMenu: null,
  overlay: 'none',
  inspectorOpen: false,
  focusedId: null,
  addMenuAt: null,
  camera: null,
  highlightedId: null,
  showOnboarding: true,
  rightTab: 'detail',
  thread: [],
  thinking: false,
  pathEnabled: true,
  hiddenTypes: [],

  selectConnection(id) {
    // Selecting a connection clears the node selection, so only one inspector
    // is ever open and it is unambiguous what the panel is describing.
    set({ selectedConnectionId: id, selectedIds: [], inspectorOpen: false })
  },

  select(id, additive = false) {
    set((s) => {
      if (id === null) {
        return {
          selectedIds: [],
          inspectorOpen: false,
          selectedConnectionId: null,
        }
      }

      if (!additive) {
        return {
          selectedIds: [id],
          inspectorOpen: true,
          selectedConnectionId: null,
        }
      }

      const exists = s.selectedIds.includes(id)
      const next = exists
        ? s.selectedIds.filter((existing) => existing !== id)
        : [...s.selectedIds, id]

      return {
        selectedIds: next,
        inspectorOpen: next.length > 0,
        selectedConnectionId: null,
      }
    })
  },

  selectMany(ids) {
    set({ selectedIds: ids, inspectorOpen: ids.length > 0 })
  },

  clearSelection() {
    set({
      selectedIds: [],
      selectedConnectionId: null,
      inspectorOpen: false,
      focusedId: null,
    })
  },

  setHovered(id) {
    if (get().hoveredId !== id) set({ hoveredId: id })
  },

  setDragging(id) {
    set({ draggingId: id })
  },

  startDraft(sourceId, cursor) {
    set({ draft: { sourceId, cursor, targetId: null } })
  },

  updateDraft(cursor, targetId) {
    set((s) => (s.draft ? { draft: { ...s.draft, cursor, targetId } } : s))
  },

  cancelDraft() {
    set({ draft: null })
  },

  commitDraft(screen) {
    const { draft } = get()
    if (!draft?.targetId || draft.targetId === draft.sourceId) {
      set({ draft: null })
      return
    }

    set({
      pending: { sourceId: draft.sourceId, targetId: draft.targetId, screen },
      draft: null,
    })
  },

  clearPending() {
    set({ pending: null })
  },

  beginConnect(sourceId) {
    set({ connectFrom: sourceId, draft: null })
  },

  cancelConnect() {
    set({ connectFrom: null })
  },

  completeConnect(targetId, screen) {
    const { connectFrom } = get()
    if (!connectFrom || connectFrom === targetId) {
      set({ connectFrom: null })
      return
    }
    set({
      pending: { sourceId: connectFrom, targetId, screen },
      connectFrom: null,
    })
  },

  openContextMenu(state) {
    set({ contextMenu: state })
  },

  closeContextMenu() {
    set({ contextMenu: null })
  },

  setOverlay(overlay) {
    set({ overlay })
  },

  setInspectorOpen(open) {
    set({ inspectorOpen: open })
  },

  setFocused(id) {
    set({ focusedId: id })
  },

  openAddMenu(at) {
    set({ addMenuAt: at })
  },

  flyTo(target, distance) {
    cameraToken += 1
    set({ camera: { target, distance, token: cameraToken } })
  },

  consumeCamera() {
    set({ camera: null })
  },

  highlight(id) {
    set({ highlightedId: id })
  },

  dismissOnboarding() {
    set({ showOnboarding: false })
  },

  setRightTab(tab) {
    set({ rightTab: tab })
  },

  pushMessage(message) {
    set((s) => ({ thread: [...s.thread, message] }))
  },

  setThinking(thinking) {
    set({ thinking })
  },

  toggleProposed(messageId, key) {
    set((s) => ({
      thread: s.thread.map((m) =>
        m.id !== messageId || !m.items
          ? m
          : {
              ...m,
              items: m.items.map((i) =>
                i.key === key ? { ...i, accepted: !i.accepted } : i,
              ),
            },
      ),
    }))
  },

  resolveMessage(messageId) {
    set((s) => ({
      thread: s.thread.map((m) =>
        m.id === messageId ? { ...m, resolved: true } : m,
      ),
    }))
  },

  setPathEnabled(enabled) {
    set({ pathEnabled: enabled })
  },

  toggleType(type) {
    set((s) => ({
      hiddenTypes: s.hiddenTypes.includes(type)
        ? s.hiddenTypes.filter((t) => t !== type)
        : [...s.hiddenTypes, type],
    }))
  },

  showAllTypes() {
    set({ hiddenTypes: [] })
  },
}))

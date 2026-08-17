import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { temporal } from 'zundo'
import { createId, nowISO } from '@/core/id'
import {
  connectionExists,
  danglingConnectionIds,
  findFreePosition,
} from '@/core/graph'
import { layoutGraph } from '@/core/layout'
import type {
  Connection,
  ConnectionStrength,
  NodeGroup,
  NodeType,
  RelationshipType,
  Vec3,
  VoidNode,
  Workspace,
  WorkspaceSummary,
} from '@/core/types'
import { localRepository } from '@/data/localRepository'
import type { WorkspaceRepository } from '@/data/repository'
import {
  ASSISTANT_ACTOR,
  createAudit,
  createConnection,
  createNode,
  createWorkspace,
} from '@/data/factory'

/** What `applyProposal` consumes: entities and links keyed by title. */
export interface ProposalDraft {
  entities: Array<{
    title: string
    type: NodeType
    description?: string
    tags?: string[]
  }>
  links: Array<{
    sourceTitle: string
    targetTitle: string
    relationshipType: RelationshipType
    label?: string
  }>
}
import { createSeedWorkspace } from '@/data/seed'

/**
 * The graph store owns everything that belongs to the user's document:
 * nodes, connections, groups and the workspace list.
 *
 * Ephemeral interface state (selection, hover, open menus) deliberately lives
 * in `useSessionStore` instead. Two reasons: undo/redo should not replay a
 * hover, and the 3D scene can subscribe to hover changes without re-rendering
 * on every graph mutation.
 */

/** Swappable at the module boundary â€” see `data/repository.ts`. */
const repository: WorkspaceRepository = localRepository

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'

/** Bump when the example case changes, to offer it to existing installs. */
const SEED_VERSION = 13

/** Only these fields are tracked by undo/redo. */
interface TrackedState {
  nodes: Record<string, VoidNode>
  connections: Record<string, Connection>
  groups: Record<string, NodeGroup>
}

interface GraphState extends TrackedState {
  workspaceId: string | null
  workspaceName: string
  workspaceSummary: string
  workspaces: WorkspaceSummary[]
  status: LoadStatus

  // lifecycle
  boot: () => Promise<void>
  openWorkspace: (id: string) => Promise<void>
  newWorkspace: (name?: string) => Promise<void>
  renameWorkspace: (name: string) => void
  deleteWorkspace: (id: string) => Promise<void>

  // nodes
  addNode: (type: NodeType, position: Vec3, title?: string) => string
  updateNode: (id: string, patch: Partial<VoidNode>) => void
  moveNode: (id: string, position: Vec3) => void
  moveNodes: (moves: Array<{ id: string; position: Vec3 }>) => void
  deleteNodes: (ids: string[]) => void
  duplicateNodes: (ids: string[]) => string[]

  // connections
  connect: (
    sourceNodeId: string,
    targetNodeId: string,
    relationshipType?: RelationshipType,
    strength?: ConnectionStrength,
  ) => string | null
  updateConnection: (id: string, patch: Partial<Connection>) => void
  deleteConnection: (id: string) => void

  /** Re-run the force layout over the whole board. */
  tidyLayout: () => void

  /**
   * Commit an assistant proposal the user has accepted.
   * Returns the ids of everything created.
   */
  applyProposal: (draft: ProposalDraft) => string[]

  // groups
  createGroup: (name: string, color: string, nodeIds: string[]) => string
  assignGroup: (nodeIds: string[], groupId: string | undefined) => void
  deleteGroup: (id: string) => void
}

function touch(state: GraphState, id: string) {
  const node = state.nodes[id]
  if (node) node.updatedAt = nowISO()
}

export const useGraphStore = create<GraphState>()(
  temporal(
    immer<GraphState>((set, get) => ({
      nodes: {},
      connections: {},
      groups: {},
      workspaceId: null,
      workspaceName: '',
      workspaceSummary: '',
      workspaces: [],
      status: 'idle',

      async boot() {
        set((s) => {
          s.status = 'loading'
        })

        try {
          let summaries = await repository.list()

          // Plant the example case on first launch, and again whenever a newer
          // one ships. Existing workspaces are never touched â€” a demo graph is
          // not worth destroying somebody's actual work over â€” so an old
          // example simply stays behind until the user deletes it.
          const plantedVersion =
            (await repository.getMeta<number>('seedVersion')) ?? 0

          if (summaries.length === 0 || plantedVersion < SEED_VERSION) {
            const seed = createSeedWorkspace()
            await repository.save(seed)
            await repository.setActiveId(seed.id)
            await repository.setMeta('seedVersion', SEED_VERSION)
            summaries = await repository.list()
          }

          const activeId = await repository.getActiveId()
          const targetId = activeId ?? summaries[0]?.id

          if (!targetId) throw new Error('no workspace available')

          const workspace = await repository.get(targetId)
          if (!workspace) throw new Error('workspace missing')

          set((s) => {
            s.nodes = workspace.nodes
            s.connections = workspace.connections
            s.groups = workspace.groups
            s.workspaceId = workspace.id
            s.workspaceName = workspace.name
            s.workspaceSummary = workspace.summary ?? ''
            s.workspaces = summaries
            s.status = 'ready'
          })

          useGraphStore.temporal.getState().clear()
        } catch {
          set((s) => {
            s.status = 'error'
          })
        }
      },

      async openWorkspace(id) {
        const workspace = await repository.get(id)
        if (!workspace) return

        await repository.setActiveId(id)

        set((s) => {
          s.nodes = workspace.nodes
          s.connections = workspace.connections
          s.groups = workspace.groups
          s.workspaceId = workspace.id
          s.workspaceName = workspace.name

          s.workspaceSummary = workspace.summary ?? ''
        })

        // History must not cross a workspace boundary.
        useGraphStore.temporal.getState().clear()
      },

      async newWorkspace(name = 'New workspace') {
        const workspace = createWorkspace(name)
        await repository.save(workspace)
        await repository.setActiveId(workspace.id)

        set((s) => {
          s.nodes = {}
          s.connections = {}
          s.groups = {}
          s.workspaceId = workspace.id
          s.workspaceName = workspace.name

          s.workspaceSummary = ''
          s.workspaces = [
            {
              id: workspace.id,
              name: workspace.name,
              nodeCount: 0,
              updatedAt: workspace.updatedAt,
            },
            ...s.workspaces,
          ]
        })

        useGraphStore.temporal.getState().clear()
      },

      renameWorkspace(name) {
        set((s) => {
          s.workspaceName = name
          const entry = s.workspaces.find((w) => w.id === s.workspaceId)
          if (entry) entry.name = name
        })
      },

      async deleteWorkspace(id) {
        await repository.remove(id)
        const summaries = await repository.list()

        set((s) => {
          s.workspaces = summaries
        })

        if (get().workspaceId === id) {
          const next = summaries[0]
          if (next) {
            await get().openWorkspace(next.id)
          } else {
            await get().newWorkspace('First workspace')
          }
        }
      },

      addNode(type, position, title) {
        const free = findFreePosition(position, get().nodes)
        const node = createNode({
          type,
          position: free,
          title: title ?? 'Untitled',
        })

        set((s) => {
          s.nodes[node.id] = node
        })

        return node.id
      },

      updateNode(id, patch) {
        set((s) => {
          const node = s.nodes[id]
          if (!node) return
          Object.assign(node, patch)
          node.updatedAt = nowISO()
        })
      },

      moveNode(id, position) {
        set((s) => {
          const node = s.nodes[id]
          if (!node) return
          node.position = position
          touch(s, id)
        })
      },

      moveNodes(moves) {
        set((s) => {
          for (const { id, position } of moves) {
            const node = s.nodes[id]
            if (!node) continue
            node.position = position
            node.updatedAt = nowISO()
          }
        })
      },

      deleteNodes(ids) {
        const doomed = new Set(ids)
        const edges = danglingConnectionIds(doomed, get().connections)

        set((s) => {
          for (const id of doomed) delete s.nodes[id]
          for (const id of edges) delete s.connections[id]
        })
      },

      duplicateNodes(ids) {
        const source = get().nodes
        const created: string[] = []

        set((s) => {
          for (const id of ids) {
            const original = source[id]
            if (!original) continue

            const position = findFreePosition(
              [
                original.position[0] + 1.6,
                original.position[1] + 0.4,
                original.position[2] + 1.6,
              ],
              s.nodes,
            )

            // Strip identity and timestamps from the original before copying,
            // otherwise the duplicate would overwrite its source.
            const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = original

            const copy = createNode({
              ...rest,
              position,
              title: `${original.title} copy`,
            })

            s.nodes[copy.id] = copy
            created.push(copy.id)
          }
        })

        return created
      },

      connect(sourceNodeId, targetNodeId, relationshipType, strength) {
        if (sourceNodeId === targetNodeId) return null

        const { nodes, connections } = get()
        if (!nodes[sourceNodeId] || !nodes[targetNodeId]) return null

        const type = relationshipType ?? 'relatedTo'
        if (connectionExists(connections, sourceNodeId, targetNodeId, type)) {
          return null
        }

        const connection = createConnection(
          sourceNodeId,
          targetNodeId,
          type,
          strength ?? 'normal',
        )

        set((s) => {
          s.connections[connection.id] = connection
        })

        return connection.id
      },

      updateConnection(id, patch) {
        set((s) => {
          const connection = s.connections[id]
          if (!connection) return
          Object.assign(connection, patch)
        })
      },

      deleteConnection(id) {
        set((s) => {
          delete s.connections[id]
        })
      },

      tidyLayout() {
        const { nodes, connections } = get()
        const arranged = layoutGraph(
          Object.values(nodes),
          Object.values(connections),
        )

        set((s) => {
          for (const [id, position] of arranged) {
            const node = s.nodes[id]
            if (node) node.position = position
          }
        })
      },

      applyProposal(draft) {
        const created: string[] = []
        const byTitle = new Map<string, string>()

        // Anything already on the board with the same name is reused rather
        // than duplicated â€” the assistant is adding to a case, not replacing it.
        for (const node of Object.values(get().nodes)) {
          byTitle.set(node.title.trim().toLowerCase(), node.id)
        }

        set((s) => {
          for (const entity of draft.entities) {
            const key = entity.title.trim().toLowerCase()
            if (byTitle.has(key)) continue

            const node = createNode({
              type: entity.type,
              position: findFreePosition([0, 0, 0], s.nodes, 9),
              title: entity.title,
              description: entity.description ?? '',
              tags: entity.tags ?? [],
              addedBy: ASSISTANT_ACTOR,
              audit: [
                createAudit('Drafted from your description', ASSISTANT_ACTOR),
              ],
            })

            s.nodes[node.id] = node
            byTitle.set(key, node.id)
            created.push(node.id)
          }

          for (const link of draft.links) {
            const a = byTitle.get(link.sourceTitle.trim().toLowerCase())
            const b = byTitle.get(link.targetTitle.trim().toLowerCase())
            if (!a || !b || a === b) continue
            if (connectionExists(s.connections, a, b, link.relationshipType)) continue

            // Everything the assistant infers starts unverified. A machine's
            // guess must never look like an evidenced finding.
            const connection = createConnection(
              a, b, link.relationshipType, 'weak', link.label, [], ASSISTANT_ACTOR,
            )
            s.connections[connection.id] = connection
            created.push(connection.id)
          }
        })

        return created
      },

      createGroup(name, color, nodeIds) {
        const group: NodeGroup = { id: createId('g'), name, color }

        set((s) => {
          s.groups[group.id] = group
          for (const id of nodeIds) {
            const node = s.nodes[id]
            if (node) node.groupId = group.id
          }
        })

        return group.id
      },

      assignGroup(nodeIds, groupId) {
        set((s) => {
          for (const id of nodeIds) {
            const node = s.nodes[id]
            if (node) node.groupId = groupId
          }
        })
      },

      deleteGroup(id) {
        set((s) => {
          delete s.groups[id]
          for (const node of Object.values(s.nodes)) {
            if (node.groupId === id) node.groupId = undefined
          }
        })
      },
    })),
    {
      limit: 100,
      // Undo should replay the document, never the workspace list or status.
      partialize: (state): TrackedState => ({
        nodes: state.nodes,
        connections: state.connections,
        groups: state.groups,
      }),
      equality: (a, b) =>
        a.nodes === b.nodes &&
        a.connections === b.connections &&
        a.groups === b.groups,
    },
  ),
)

export const undo = () => useGraphStore.temporal.getState().undo()
export const redo = () => useGraphStore.temporal.getState().redo()

/** Snapshot of the live document, for persistence. */
export function currentWorkspace(): Workspace | null {
  const s = useGraphStore.getState()
  if (!s.workspaceId) return null

  return {
    id: s.workspaceId,
    name: s.workspaceName,
    summary: s.workspaceSummary,
    nodes: s.nodes,
    connections: s.connections,
    groups: s.groups,
    createdAt: s.workspaces.find((w) => w.id === s.workspaceId)?.updatedAt ??
      nowISO(),
    updatedAt: nowISO(),
  }
}

export { repository }


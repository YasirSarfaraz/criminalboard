import { del, get, set } from 'idb-keyval'
import type { Workspace, WorkspaceSummary } from '@/core/types'
import { summarize, type WorkspaceRepository } from './repository'

/**
 * IndexedDB-backed persistence. Chosen over localStorage because graphs with
 * images and long notes comfortably exceed the 5MB string quota, and because
 * idb writes do not block the main thread — which matters when autosave fires
 * while the user is mid-drag.
 *
 * Layout:
 *   void:index            -> WorkspaceSummary[]
 *   void:workspace:<id>   -> Workspace
 *   void:active           -> string
 */

const INDEX_KEY = 'void:index'
const ACTIVE_KEY = 'void:active'
const workspaceKey = (id: string) => `void:workspace:${id}`

async function readIndex(): Promise<WorkspaceSummary[]> {
  return (await get<WorkspaceSummary[]>(INDEX_KEY)) ?? []
}

async function writeIndex(index: WorkspaceSummary[]): Promise<void> {
  await set(INDEX_KEY, index)
}

export const localRepository: WorkspaceRepository = {
  async list() {
    const index = await readIndex()
    return [...index].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async get(id) {
    return get<Workspace>(workspaceKey(id))
  },

  async save(workspace) {
    await set(workspaceKey(workspace.id), workspace)

    // Keep the summary index in step so the switcher never shows stale counts.
    const index = await readIndex()
    const summary = summarize(workspace)
    const position = index.findIndex((entry) => entry.id === workspace.id)

    if (position === -1) {
      index.push(summary)
    } else {
      index[position] = summary
    }

    await writeIndex(index)
  },

  async remove(id) {
    await del(workspaceKey(id))
    await writeIndex((await readIndex()).filter((entry) => entry.id !== id))

    if ((await get<string>(ACTIVE_KEY)) === id) {
      await del(ACTIVE_KEY)
    }
  },

  async getActiveId() {
    return get<string>(ACTIVE_KEY)
  },

  async setActiveId(id) {
    await set(ACTIVE_KEY, id)
  },

  async getMeta<T>(key: string) {
    return get<T>(`void:meta:${key}`)
  },

  async setMeta<T>(key: string, value: T) {
    await set(`void:meta:${key}`, value)
  },
}

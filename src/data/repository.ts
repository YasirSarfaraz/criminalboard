import type { Workspace, WorkspaceSummary } from '@/core/types'

/**
 * The storage seam.
 *
 * The app talks only to this interface. v1 ships `localRepository`
 * (IndexedDB); swapping in an HTTP adapter backed by Express + Postgres later
 * requires no change to the store, the UI or the 3D scene.
 *
 * Every method is async on purpose — even the local implementation — so that a
 * networked adapter is a drop-in rather than a refactor.
 */
export interface WorkspaceRepository {
  list(): Promise<WorkspaceSummary[]>
  get(id: string): Promise<Workspace | undefined>
  save(workspace: Workspace): Promise<void>
  remove(id: string): Promise<void>
  /** Id of the workspace to open on boot. */
  getActiveId(): Promise<string | undefined>
  setActiveId(id: string): Promise<void>

  /**
   * Small key/value slot for storage-level bookkeeping that is not part of any
   * workspace — currently just which version of the example case has been
   * planted, so a newer one can be offered without destroying existing work.
   */
  getMeta<T>(key: string): Promise<T | undefined>
  setMeta<T>(key: string, value: T): Promise<void>
}

export function summarize(workspace: Workspace): WorkspaceSummary {
  return {
    id: workspace.id,
    name: workspace.name,
    nodeCount: Object.keys(workspace.nodes).length,
    updatedAt: workspace.updatedAt,
  }
}

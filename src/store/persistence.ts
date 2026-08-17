import { currentWorkspace, repository, useGraphStore } from './useGraphStore'

/**
 * Autosave.
 *
 * Writes are debounced because a single drag produces a mutation per frame,
 * and IndexedDB does not need sixty writes a second. A trailing flush on
 * `visibilitychange` and `pagehide` covers the case where the user closes the
 * tab inside the debounce window — that is the difference between "saves
 * reliably" and "usually saves".
 */

const DEBOUNCE_MS = 600

let timer: ReturnType<typeof setTimeout> | null = null
let dirty = false
let saving = false

async function flush(): Promise<void> {
  if (!dirty || saving) return

  const workspace = currentWorkspace()
  if (!workspace) return

  saving = true
  dirty = false

  try {
    await repository.save(workspace)

    // Keep the switcher's node counts honest without a second read.
    useGraphStore.setState((s) => {
      const entry = s.workspaces.find((w) => w.id === workspace.id)
      if (!entry) return s

      return {
        workspaces: s.workspaces.map((w) =>
          w.id === workspace.id
            ? {
                ...w,
                name: workspace.name,
                nodeCount: Object.keys(workspace.nodes).length,
                updatedAt: workspace.updatedAt,
              }
            : w,
        ),
      }
    })
  } catch (error) {
    // Re-arm so a transient failure retries on the next mutation.
    dirty = true
    console.error('[void] autosave failed', error)
  } finally {
    saving = false
  }
}

function schedule() {
  dirty = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = null
    void flush()
  }, DEBOUNCE_MS)
}

export function startAutosave(): () => void {
  const unsubscribe = useGraphStore.subscribe((state, previous) => {
    if (state.status !== 'ready') return

    const changed =
      state.nodes !== previous.nodes ||
      state.connections !== previous.connections ||
      state.groups !== previous.groups ||
      state.workspaceName !== previous.workspaceName

    if (changed) schedule()
  })

  const flushNow = () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
    void flush()
  }

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') flushNow()
  }

  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', flushNow)

  return () => {
    unsubscribe()
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', flushNow)
    flushNow()
  }
}

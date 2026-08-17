import { Layers, Plus, Search } from 'lucide-react'
import { useGraphStore } from '@/store/useGraphStore'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'
import { IconButton } from './primitives'

/**
 * The only chrome that is always on screen.
 *
 * A wordmark, the current workspace, and three affordances. Everything else in
 * the application appears in response to something the user did.
 */
export function TopBar() {
  const workspaceName = useGraphStore((s) => s.workspaceName)
  const nodeCount = useGraphStore((s) => Object.keys(s.nodes).length)
  const linkCount = useGraphStore((s) => Object.keys(s.connections).length)
  const summary = useGraphStore((s) => s.workspaceSummary)

  const setOverlay = useSessionStore((s) => s.setOverlay)
  const overlay = useSessionStore((s) => s.overlay)
  const openAddMenu = useSessionStore((s) => s.openAddMenu)

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-4">
      <div className="pointer-events-auto flex items-center gap-3">
        <div className="flex items-baseline gap-2.5 px-1">
          <span
            className="text-[15px] font-semibold tracking-[0.28em] text-mist-100"
            style={{ textShadow: '0 0 20px rgba(125,211,252,0.28)' }}
          >
            VOID
          </span>
        </div>

        <div className="h-4 w-px bg-white/8" />

        <button
          type="button"
          onClick={() => setOverlay(overlay === 'workspaces' ? 'none' : 'workspaces')}
          className="group flex items-start gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-white/5"
        >
          <Layers size={13} className="mt-0.5 text-mist-500 group-hover:text-mist-300" />
          <span className="flex flex-col">
            <span className="max-w-[340px] truncate text-[13px] text-mist-100">
              {workspaceName || 'Workspace'}
            </span>
            {/* Case status line — what the file is, at a glance. */}
            <span className="flex items-center gap-1.5 text-[10.5px] text-mist-500">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              OPEN · {nodeCount} entities · {linkCount} links
              {summary ? ` · ${summary}` : ''}
            </span>
          </span>
        </button>
      </div>

      <div className="pointer-events-auto flex items-center gap-1">
        <IconButton
          label="Search (Cmd K)"
          active={overlay === 'search'}
          onClick={() => setOverlay(overlay === 'search' ? 'none' : 'search')}
        >
          <Search size={16} />
        </IconButton>

        <IconButton
          label="Add node (N)"
          onClick={() =>
            openAddMenu({
              screen: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
              world: cameraAnchor.position,
            })
          }
        >
          <Plus size={17} />
        </IconButton>
      </div>
    </header>
  )
}

import { useEffect } from 'react'
import { VoidCanvas } from '@/scene/VoidCanvas'
import { useGraphStore } from '@/store/useGraphStore'
import { startAutosave } from '@/store/persistence'
import { TopBar } from '@/ui/TopBar'
import { Toolbar } from '@/ui/Toolbar'
import { RightPanel } from '@/ui/RightPanel'
import { CaseRail } from '@/ui/CaseRail'
import { SearchPalette } from '@/ui/SearchPalette'
import { ContextMenu } from '@/ui/ContextMenu'
import { AddNodeMenu } from '@/ui/AddNodeMenu'
import { RelationshipPicker } from '@/ui/RelationshipPicker'
import { WorkspacePanel } from '@/ui/WorkspacePanel'
import { Shortcuts } from '@/ui/Shortcuts'
import { EmptyState, Onboarding } from '@/ui/Onboarding'
import { ConnectBanner, PathBanner } from '@/ui/ConnectBanner'
import { FilterBar } from '@/ui/FilterBar'
import { Legend } from '@/ui/Legend'
import { useKeyboard } from '@/ui/useKeyboard'

/**
 * The canvas fills the viewport and everything else floats over it.
 *
 * The overlay root is `pointer-events-none` so the void keeps the pointer by
 * default; each panel opts back in. That is what stops invisible UI containers
 * from stealing orbit drags near the edges of the screen.
 */
export default function App() {
  const boot = useGraphStore((s) => s.boot)
  const status = useGraphStore((s) => s.status)

  useKeyboard()

  useEffect(() => {
    void boot()
  }, [boot])

  useEffect(() => startAutosave(), [])

  return (
    <div className="relative h-full w-full overflow-hidden bg-void-950">
      {/*
        The board occupies only the space between the rail and the panel, and
        the 3D canvas is inset to match. When it spanned the whole window the
        camera framed the board against the window's centre, so a third of the
        case sat permanently behind the panels — and clicks over there landed
        on geometry the user could not see.
      */}
      <div className="absolute bottom-0 left-[268px] right-[360px] top-14">
        <VoidCanvas />

        {/*
          Vignette. A CSS overlay rather than a post-processing pass — visually
          identical over a near-black scene, and it costs no render target.
        */}
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.5) 100%)',
          }}
        />
      </div>

      <div className="pointer-events-none absolute inset-0">
        <TopBar />
        <CaseRail />
        <RightPanel />
        <Toolbar />
        <FilterBar />
        <Legend />
        <ConnectBanner />
        <PathBanner />
        <EmptyState />
        <Onboarding />

        <SearchPalette />
        <WorkspacePanel />
        <AddNodeMenu />
        <ContextMenu />
        <RelationshipPicker />
        <Shortcuts />
      </div>

      <BootVeil visible={status !== 'ready'} failed={status === 'error'} />
    </div>
  )
}

/**
 * Covers the first frames while IndexedDB is read, then fades. Without it the
 * user sees an empty void for a beat and assumes their work is gone.
 */
function BootVeil({ visible, failed }: { visible: boolean; failed: boolean }) {
  return (
    <div
      className={[
        'pointer-events-none absolute inset-0 z-50 grid place-items-center bg-void-950',
        'transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
        visible ? 'opacity-100' : 'opacity-0',
      ].join(' ')}
    >
      {failed ? (
        <p className="text-[13px] text-rose-300/80">
          Could not open your workspace. Check browser storage permissions.
        </p>
      ) : (
        <span
          className="text-[15px] font-semibold tracking-[0.28em] text-mist-500"
          style={{ textShadow: '0 0 24px rgba(125,211,252,0.2)' }}
        >
          VOID
        </span>
      )}
    </div>
  )
}

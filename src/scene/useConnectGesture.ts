import { useCallback } from 'react'
import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useSessionStore } from '@/store/useSessionStore'
import { useDragPlane } from './useDragPlane'
import type { Vec3 } from '@/core/types'

/**
 * Pulling a connection out of a node.
 *
 * Shared by the hover handle and by shift-drag on the node body, so both
 * gestures behave identically — the same draft line, the same snapping, the
 * same relationship prompt on release. One implementation also means the
 * forgiving parts (drop onto the target's *label*, not just its geometry;
 * cancel cleanly on a stray release) only had to be got right once.
 */
export function useConnectGesture(nodeId: string) {
  const gl = useThree((s) => s.gl)
  // OrbitControls is bound to the canvas, so stopping propagation on the R3F
  // event will not stop it orbiting. It has to be switched off in the same tick.
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null
  const { projectOnto } = useDragPlane()

  const startDraft = useSessionStore((s) => s.startDraft)
  const updateDraft = useSessionStore((s) => s.updateDraft)
  const commitDraft = useSessionStore((s) => s.commitDraft)
  const cancelDraft = useSessionStore((s) => s.cancelDraft)

  return useCallback(
    (event: ThreeEvent<PointerEvent>, origin: Vec3) => {
      event.stopPropagation()
      if (controls) controls.enabled = false

      startDraft(nodeId, origin)
      gl.domElement.style.cursor = 'crosshair'

      const onMove = (e: PointerEvent) => {
        const point = projectOnto(origin, e)
        if (!point) return

        // The drop target comes from the shared hover state, which every node
        // keeps current as the pointer passes over it.
        const hoveredId = useSessionStore.getState().hoveredId
        updateDraft(point, hoveredId && hoveredId !== nodeId ? hoveredId : null)
      }

      const onUp = (e: PointerEvent) => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        gl.domElement.style.cursor = 'auto'

        const draft = useSessionStore.getState().draft
        if (draft?.targetId) commitDraft({ x: e.clientX, y: e.clientY })
        else cancelDraft()
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [
      cancelDraft,
      commitDraft,
      controls,
      gl,
      nodeId,
      projectOnto,
      startDraft,
      updateDraft,
    ],
  )
}

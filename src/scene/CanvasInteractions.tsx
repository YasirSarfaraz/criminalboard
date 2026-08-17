import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import { useSessionStore } from '@/store/useSessionStore'

/**
 * Canvas-level pointer behaviour that does not belong to any single object.
 *
 * The right-click case needs explaining: OrbitControls binds the right button
 * to panning and swallows the browser's `contextmenu` event, so a naive
 * handler never fires. Instead we watch the raw pointer and treat a right
 * press that never moved as a click — which lets right-drag keep panning while
 * right-click still opens the menu.
 */
export function CanvasInteractions() {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const controls = useThree((s) => s.controls) as
    | { target: Vector3 }
    | null

  const openContextMenu = useSessionStore((s) => s.openContextMenu)
  const closeContextMenu = useSessionStore((s) => s.closeContextMenu)

  useEffect(() => {
    const element = gl.domElement
    let downX = 0
    let downY = 0
    let tracking = false

    /** Where a screen point lands on the plane through the orbit target. */
    const worldAt = (clientX: number, clientY: number): [number, number, number] => {
      const rect = element.getBoundingClientRect()
      const ndc = new Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1,
      )

      const raycaster = new Raycaster()
      raycaster.setFromCamera(ndc, camera)

      const anchor = controls?.target ?? new Vector3()
      const normal = camera.getWorldDirection(new Vector3()).negate()
      const plane = new Plane().setFromNormalAndCoplanarPoint(normal, anchor)

      const hit = new Vector3()
      if (raycaster.ray.intersectPlane(plane, hit)) {
        return [hit.x, hit.y, hit.z]
      }

      return [anchor.x, anchor.y, anchor.z]
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 2) return
      tracking = true
      downX = event.clientX
      downY = event.clientY
    }

    const onPointerUp = (event: PointerEvent) => {
      if (event.button !== 2 || !tracking) return
      tracking = false

      // Right-drag is a pan; only a stationary right press is a menu click.
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 4) return

      // A node's own handler stops propagation and opens its own menu, so
      // reaching here means the click landed on empty space.
      openContextMenu({
        x: event.clientX,
        y: event.clientY,
        nodeId: null,
        world: worldAt(event.clientX, event.clientY),
      })
    }

    const onContextMenu = (event: MouseEvent) => event.preventDefault()

    element.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointerup', onPointerUp)
    element.addEventListener('contextmenu', onContextMenu)

    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('contextmenu', onContextMenu)
    }
  }, [camera, controls, gl, openContextMenu])

  // Any left press on empty space dismisses the menu.
  useEffect(() => {
    const element = gl.domElement
    const onDown = (event: PointerEvent) => {
      if (event.button === 0) closeContextMenu()
    }
    element.addEventListener('pointerdown', onDown)
    return () => element.removeEventListener('pointerdown', onDown)
  }, [closeContextMenu, gl])

  return null
}

/**
 * Clicking empty space clears the selection. Rendered as a large invisible
 * sphere behind everything, because R3F only reports misses on real geometry.
 */
export function BackdropCatcher() {
  const clearSelection = useSessionStore((s) => s.clearSelection)
  const setOverlay = useSessionStore((s) => s.setOverlay)
  const cancelConnect = useSessionStore((s) => s.cancelConnect)

  return (
    <mesh
      onClick={(event) => {
        // Only an unobstructed click on the backdrop counts — a click at the
        // end of an orbit drag is navigation, not a deselect.
        if (event.delta > 4) return

        // Missing the target is the most common way to abandon a connection,
        // so empty space cancels rather than silently leaving the mode armed.
        if (useSessionStore.getState().connectFrom) {
          cancelConnect()
          return
        }

        clearSelection()
        setOverlay('none')
      }}
      scale={400}
      renderOrder={-100}
    >
      <sphereGeometry args={[1, 12, 8]} />
      <meshBasicMaterial
        colorWrite={false}
        depthWrite={false}
        side={1 /* BackSide */}
        transparent
        opacity={0}
      />
    </mesh>
  )
}

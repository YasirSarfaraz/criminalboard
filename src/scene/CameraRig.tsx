import { useCallback, useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { Vector3 } from 'three'
import { cameraAnchor, useSessionStore } from '@/store/useSessionStore'
import { useGraphStore } from '@/store/useGraphStore'
import { boundsOf, frameDistance } from '@/core/graph'

/**
 * Camera and navigation.
 *
 * Every camera move in the application — search results, double-click, focus
 * mode, frame-all — routes through the same `flyTo` command and the same
 * easing curve. That shared motion signature is most of why the app feels
 * like one piece of software rather than a pile of features.
 */

/** Higher converges faster. Tuned so a long flight lands in a little under a second. */
const EASE = 2.8

export function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null)
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  const command = useSessionStore((s) => s.camera)
  const consumeCamera = useSessionStore((s) => s.consumeCamera)
  const draggingId = useSessionStore((s) => s.draggingId)
  const draft = useSessionStore((s) => s.draft)

  /** A flight in progress. Null whenever the user has direct control. */
  const flight = useRef<{ target: Vector3; position: Vector3 } | null>(null)

  /**
   * Frame the whole board once it first loads.
   *
   * A fixed camera position cannot be right: how far back you need to stand
   * depends entirely on how big the case is, and the layout pass sizes the
   * board from the number of cards. Guessing a distance meant opening either
   * inside the wall or a hundred units away from it.
   */
  const framed = useRef(false)
  const nodes = useGraphStore((s) => s.nodes)

  useEffect(() => {
    if (framed.current) return

    const list = Object.values(nodes)
    if (list.length === 0) return

    framed.current = true
    const bounds = boundsOf(list)

    const controls = controlsRef.current
    const target = new Vector3(...bounds.center)

    const perspective = camera as { fov?: number }
    const distance = frameDistance(
      list,
      perspective.fov ?? 50,
      size.width / Math.max(size.height, 1),
    )

    camera.position.set(target.x, target.y, target.z + distance)
    if (controls) {
      controls.target.copy(target)
      controls.update()
    }
  }, [camera, nodes])

  useEffect(() => {
    if (!command) return

    const controls = controlsRef.current
    if (!controls) return

    const target = new Vector3(...command.target)

    // Approach along the current view direction, so the camera never swings
    // around to an arbitrary side and the user keeps their orientation.
    const offset = camera.position.clone().sub(controls.target)
    const distance = command.distance ?? offset.length()
    const direction =
      offset.lengthSq() > 0.0001
        ? offset.normalize()
        : new Vector3(0, 0.35, 1).normalize()

    flight.current = {
      target,
      position: target.clone().addScaledVector(direction, distance),
    }

    consumeCamera()
  }, [camera, command, consumeCamera])

  /**
   * Handing control back mid-flight has to be instant. An animation that keeps
   * fighting the mouse is the fastest way to make a 3D app feel broken.
   */
  const abortFlight = useCallback(() => {
    flight.current = null
  }, [])

  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls) return

    // Orbiting while dragging a node, or while drawing a connection, would
    // fight the user for the same pointer.
    controls.enabled = !draggingId && !draft

    // Keep the spawn point for new nodes just in front of the camera, so
    // creating something puts it where the user is looking rather than at the
    // world origin they may have navigated far away from.
    const anchor = controls.target
    cameraAnchor.position = [anchor.x, anchor.y, anchor.z]

    const active = flight.current
    if (!active) {
      controls.update()
      return
    }

    // Frame-rate independent easing — the same curve at 60fps and 144fps.
    const k = 1 - Math.exp(-EASE * delta)

    camera.position.lerp(active.position, k)
    controls.target.lerp(active.target, k)
    controls.update()

    const settled =
      camera.position.distanceToSquared(active.position) < 0.004 &&
      controls.target.distanceToSquared(active.target) < 0.004

    if (settled) {
      camera.position.copy(active.position)
      controls.target.copy(active.target)
      controls.update()
      flight.current = null
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.55}
      zoomSpeed={0.85}
      panSpeed={0.7}
      minDistance={2.5}
      maxDistance={280}
      // Screen-space panning makes drag-to-pan feel like moving a sheet of
      // paper rather than sliding along an invisible ground plane.
      screenSpacePanning
      onStart={abortFlight}
    />
  )
}

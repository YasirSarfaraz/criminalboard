import { useCallback, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Plane, Raycaster, Vector2, Vector3 } from 'three'
import type { Vec3 } from '@/core/types'

/**
 * Turns 2D pointer motion into 3D translation.
 *
 * The trick that makes dragging feel spatial rather than approximate: build a
 * plane that passes through the grabbed point with its normal aimed at the
 * camera, then raycast the pointer onto it. The object tracks the cursor
 * exactly while holding its own depth, from any orbit angle.
 *
 * Holding Alt swaps the plane's normal to the camera's *up* vector, which
 * turns vertical pointer motion into motion along the view axis — that is how
 * you push something deeper into the void.
 */
export function useDragPlane() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)

  const plane = useMemo(() => new Plane(), [])
  const raycaster = useMemo(() => new Raycaster(), [])
  const ndc = useMemo(() => new Vector2(), [])
  const hit = useMemo(() => new Vector3(), [])
  const normal = useMemo(() => new Vector3(), [])
  const anchor = useMemo(() => new Vector3(), [])
  const offset = useMemo(() => new Vector3(), [])

  const depthMode = useRef(false)

  /** Call on pointer-down. `grabbed` is the object's current world position. */
  const begin = useCallback(
    (grabbed: Vec3, event: PointerEvent, pointOnObject?: Vector3) => {
      depthMode.current = event.altKey
      anchor.set(grabbed[0], grabbed[1], grabbed[2])

      if (depthMode.current) {
        normal.copy(camera.up).normalize()
      } else {
        camera.getWorldDirection(normal)
        normal.negate()
      }

      plane.setFromNormalAndCoplanarPoint(normal, anchor)

      // Preserve the grab offset so the object does not snap its centre to the
      // cursor the instant you touch it.
      if (pointOnObject) {
        offset.copy(anchor).sub(pointOnObject)
      } else {
        offset.set(0, 0, 0)
      }
    },
    [anchor, camera, normal, offset, plane],
  )

  /** Call on pointer-move. Returns the object's new world position. */
  const move = useCallback(
    (event: PointerEvent): Vec3 | null => {
      const rect = gl.domElement.getBoundingClientRect()

      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )

      raycaster.setFromCamera(ndc, camera)

      if (!raycaster.ray.intersectPlane(plane, hit)) return null

      hit.add(offset)
      return [hit.x, hit.y, hit.z]
    },
    [camera, gl, hit, ndc, offset, plane, raycaster],
  )

  /**
   * Projects the pointer onto a plane through an arbitrary world point.
   * Used by the connection draft line, which has no grabbed object.
   */
  const projectOnto = useCallback(
    (through: Vec3, event: PointerEvent): Vec3 | null => {
      anchor.set(through[0], through[1], through[2])
      camera.getWorldDirection(normal)
      normal.negate()
      plane.setFromNormalAndCoplanarPoint(normal, anchor)

      const rect = gl.domElement.getBoundingClientRect()
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      )

      raycaster.setFromCamera(ndc, camera)
      if (!raycaster.ray.intersectPlane(plane, hit)) return null

      return [hit.x, hit.y, hit.z]
    },
    [anchor, camera, gl, hit, ndc, normal, plane, raycaster],
  )

  return { begin, move, projectOnto }
}

import { useRef } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import { Group, Mesh, MeshBasicMaterial } from 'three'
import { useSessionStore } from '@/store/useSessionStore'
import { useConnectGesture } from './useConnectGesture'

/**
 * The connect affordance.
 *
 * This replaced a hairline ring drawn around the node, which was accurate to
 * the idea and miserable to use: a two-pixel target you had to find before you
 * could even begin the gesture. It is now a solid knob sitting clear of the
 * node's silhouette, with an invisible hit area roughly twice its drawn size —
 * so the click lands even when the aim does not.
 *
 * It is also no longer the only route. Shift-dragging the node body and the
 * click-to-connect mode both reach the same place; this exists to make the
 * capability *visible*, not to be the only door.
 */

interface Props {
  nodeId: string
  radius: number
  color: string
  visible: boolean
}

export function ConnectHandle({ nodeId, radius, color, visible }: Props) {
  const groupRef = useRef<Group>(null)
  const knobRef = useRef<Mesh>(null)
  const knobMat = useRef<MeshBasicMaterial>(null)
  const haloMat = useRef<MeshBasicMaterial>(null)
  const hovered = useRef(false)

  const gl = useThree((s) => s.gl)
  const beginConnectDrag = useConnectGesture(nodeId)
  const beginConnect = useSessionStore((s) => s.beginConnect)

  // Sits off the card's top-right corner, clear of both photo and caption,
  // and scales with the card so it stays proportionate at any node size.
  const offset = radius + 0.7
  const knob = Math.max(0.16, radius * 0.16)

  useFrame((_, delta) => {
    const group = groupRef.current
    const knob = knobRef.current
    if (!group || !knob || !knobMat.current || !haloMat.current) return

    const k = 1 - Math.pow(0.0006, delta)
    const target = visible ? 1 : 0

    knobMat.current.opacity += (target - knobMat.current.opacity) * k
    haloMat.current.opacity +=
      ((hovered.current ? 0.3 : 0.12) * target - haloMat.current.opacity) * k

    const scale = (visible ? (hovered.current ? 1.3 : 1) : 0.4) * 1
    knob.scale.setScalar(knob.scale.x + (scale - knob.scale.x) * k)

    // Fully hide once faded, so an invisible handle never eats a click meant
    // for whatever is behind it.
    group.visible = knobMat.current.opacity > 0.02
  })

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0) return
    const origin: [number, number, number] = [
      event.point.x,
      event.point.y,
      event.point.z,
    ]
    beginConnectDrag(event, origin)
  }

  return (
    <Billboard ref={groupRef} position={[offset * 0.72, offset * 0.72, 0]}>
      {/* Oversized invisible disc — the real hit area. */}
      <mesh
        onPointerDown={onPointerDown}
        onClick={(e) => {
          // A plain click (no drag) arms click-to-connect instead.
          e.stopPropagation()
          if (e.delta <= 3) beginConnect(nodeId)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          hovered.current = true
          gl.domElement.style.cursor = 'crosshair'
        }}
        onPointerOut={() => {
          hovered.current = false
          gl.domElement.style.cursor = 'auto'
        }}
      >
        <circleGeometry args={[knob * 3, 20]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      <mesh renderOrder={2}>
        <circleGeometry args={[knob * 2, 24]} />
        <meshBasicMaterial
          ref={haloMat}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>

      <mesh ref={knobRef} renderOrder={3}>
        <ringGeometry args={[knob * 0.5, knob, 24]} />
        <meshBasicMaterial
          ref={knobMat}
          color={color}
          transparent
          opacity={0}
          depthWrite={false}
          depthTest={false}
          toneMapped={false}
        />
      </mesh>
    </Billboard>
  )
}

import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points } from 'three'

/**
 * The void itself.
 *
 * Two shells of points at different depths. The far shell barely moves and
 * reads as background; the near shell drifts and gives parallax when the
 * camera orbits, which is what stops the scene feeling like a flat backdrop.
 * Points are cheap — this whole effect is two draw calls.
 */

interface ShellProps {
  count: number
  radius: number
  size: number
  opacity: number
  drift: number
  color: string
}

function Shell({ count, radius, size, opacity, drift, color }: ShellProps) {
  const ref = useRef<Points>(null)

  const geometry = useMemo(() => {
    const positions = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      // Uniform distribution on a sphere shell, biased outward so the centre
      // of the scene — where the graph lives — stays uncluttered.
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = radius * (0.55 + Math.random() * 0.45)

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.cos(phi)
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
    }

    const geo = new BufferGeometry()
    geo.setAttribute('position', new BufferAttribute(positions, 3))
    return geo
  }, [count, radius])

  useFrame((_, delta) => {
    const points = ref.current
    if (!points) return
    points.rotation.y += delta * drift
    points.rotation.x += delta * drift * 0.35
  })

  return (
    <points ref={ref} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={size}
        color={color}
        transparent
        opacity={opacity}
        sizeAttenuation
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

export function Starfield() {
  return (
    <group>
      <Shell
        count={1400}
        radius={190}
        size={0.55}
        opacity={0.35}
        drift={0.004}
        color="#8aa0c8"
      />
      <Shell
        count={600}
        radius={90}
        size={0.42}
        opacity={0.22}
        drift={0.012}
        color="#7dd3fc"
      />
    </group>
  )
}

import { memo, Suspense, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Billboard, Line, Text } from '@react-three/drei'
import {
  CatmullRomCurve3,
  MeshBasicMaterial,
  Quaternion,
  TubeGeometry,
  Vector3,
} from 'three'
import type { Line2 } from 'three-stdlib'
import {
  connectionLabel,
  lineStyleFor,
  relationshipFor,
} from '@/core/relationships'
import type { Connection, VoidNode } from '@/core/types'
import { useSessionStore } from '@/store/useSessionStore'
import { cardExtent } from '@/core/layout'
import { connectionPoints } from './curve'

/**
 * The string between two cards.
 *
 * Two objects share one path. The visible one is a Line2, which gives width in
 * *pixels* — so a strong link stays visibly thicker at any zoom and dashes keep
 * a constant cadence on screen. The second is an invisible tube built along the
 * same curve, and it exists solely to be clicked: a two-pixel line is a
 * hopeless target, and on an investigation board the relationship is often the
 * thing you want to edit, not the cards it joins. The tube is roughly a
 * centimetre thick in world terms, so clicking "near enough" works.
 */

interface Props {
  connection: Connection
  source: VoidNode
  target: VoidNode
  emphasis: 'none' | 'lit' | 'dim'
  onPath?: boolean
  selected?: boolean
}

function ConnectionLineInner({
  connection,
  source,
  target,
  emphasis,
  onPath = false,
  selected = false,
}: Props) {
  const [hovered, setHovered] = useState(false)
  const lineRef = useRef<Line2 | null>(null)
  const pressedAt = useRef<{ x: number; y: number } | null>(null)
  const labelRef = useRef<{ fillOpacity: number } | null>(null)
  const plateRef = useRef<MeshBasicMaterial | null>(null)

  const camera = useThree((s) => s.camera)
  const selectConnection = useSessionStore((s) => s.selectConnection)
  const openContextMenu = useSessionStore((s) => s.openContextMenu)

  const style = useMemo(
    () => lineStyleFor(connection.relationshipType, connection.strength),
    [connection.relationshipType, connection.strength],
  )

  const points = useMemo(
    () =>
      connectionPoints(
        source.position,
        target.position,
        28,
        edgeRadius(source),
        edgeRadius(target),
      ),
    [source, target],
  )

  /**
   * The clickable body. Rebuilt only when the endpoints actually move.
   *
   * The radius is generous on purpose. A string drawn two pixels wide is a
   * hopeless click target, and the relationship is often the thing you want to
   * edit rather than the cards it joins — so the invisible tube is roughly a
   * third of a card's width, which lands the click when you aim near enough.
   */
  const hitGeometry = useMemo(() => {
    const curve = new CatmullRomCurve3(points)
    return new TubeGeometry(curve, 24, 0.42, 6, false)
  }, [points])

  const midpoint = useMemo(
    () => points[Math.floor(points.length / 2)] ?? new Vector3(),
    [points],
  )

  const label = connectionLabel(connection.relationshipType, connection.label)
  const descriptor = relationshipFor(connection.relationshipType)

  /**
   * Where the arrowhead sits, and which way it points.
   *
   * Direction is half the meaning of a relationship — "created by" and
   * "contains" read backwards without it, and a board of undirected strings
   * gives you no idea where the story starts. Placed slightly past the midpoint
   * so it never collides with the label.
   */
  const arrow = useMemo(() => {
    if (!descriptor.directed) return null

    // At the target end, where an arrow belongs — it now lands just off the
    // card's edge rather than buried under it.
    const to = points[points.length - 1]
    const from = points[points.length - 3] ?? points[0]
    if (!from || !to) return null

    const direction = to.clone().sub(from).normalize()
    const quaternion = new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      direction,
    )
    return { position: to.clone().addScaledVector(direction, -0.36), quaternion }
  }, [descriptor.directed, points])

  useFrame((_, delta) => {
    const material = lineRef.current?.material
    if (!material) return

    const targetOpacity = selected
      ? 1
      : onPath
        ? 1
        : emphasis === 'dim'
          ? style.opacity * 0.15
          : hovered
            ? Math.min(1, style.opacity * 1.7)
            : emphasis === 'lit'
              ? Math.min(1, style.opacity * 1.35)
              : style.opacity

    const k = 1 - Math.pow(0.002, delta)
    material.opacity += (targetOpacity - material.opacity) * k

    // Labels follow the string's own prominence, and fade out at range so a
    // distant corner of the board reads as texture rather than as noise.
    const distance = camera.position.distanceTo(midpoint)
    const rangeFade = 1 - Math.min(Math.max((distance - 165) / 90, 0), 1)
    const labelTarget =
      (selected || hovered || onPath
        ? 1
        : emphasis === 'dim'
          ? 0.1
          : 0.8) * rangeFade

    if (labelRef.current) {
      labelRef.current.fillOpacity +=
        (labelTarget - labelRef.current.fillOpacity) * k
    }
    if (plateRef.current) {
      plateRef.current.opacity +=
        (labelTarget * 0.95 - plateRef.current.opacity) * k
    }
  })

  const width = selected
    ? style.lineWidth + 2.5
    : onPath
      ? style.lineWidth + 2
      : hovered
        ? style.lineWidth + 1.5
        : style.lineWidth

  return (
    <group>
      <Line
        ref={lineRef}
        points={points}
        color={style.color}
        lineWidth={width}
        dashed={style.dashed}
        dashSize={style.dashSize}
        gapSize={style.gapSize}
        transparent
        opacity={style.opacity}
        depthWrite={false}
        toneMapped={false}
      />

      {/* Invisible, and the only thing here you can realistically hit. */}
      <mesh
        geometry={hitGeometry}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHovered(false)
          document.body.style.cursor = ''
        }}
        /*
          Selection happens on pointer-up, not on click.

          The press must be claimed here or R3F passes it to the next object
          under the cursor — the card behind the string — which then captures
          the gesture and selects itself. But claiming it also breaks R3F's
          synthesised `click`, which is derived from the press it never saw. So
          the press is stopped and the release does the work, with a movement
          guard so a drag that happens to end over a string is not a click.
        */
        onPointerDown={(e: ThreeEvent<PointerEvent>) => {
          if (e.button !== 0) return
          e.stopPropagation()
          pressedAt.current = {
            x: e.nativeEvent.clientX,
            y: e.nativeEvent.clientY,
          }
        }}
        onPointerUp={(e: ThreeEvent<PointerEvent>) => {
          const from = pressedAt.current
          pressedAt.current = null
          if (e.button !== 0 || !from) return

          const travelled = Math.hypot(
            e.nativeEvent.clientX - from.x,
            e.nativeEvent.clientY - from.y,
          )
          if (travelled > 4) return

          e.stopPropagation()
          selectConnection(connection.id)
        }}
        onContextMenu={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation()
          e.nativeEvent.preventDefault()
          selectConnection(connection.id)
          openContextMenu({
            x: e.nativeEvent.clientX,
            y: e.nativeEvent.clientY,
            nodeId: null,
            connectionId: connection.id,
            world: [midpoint.x, midpoint.y, midpoint.z],
          })
        }}
      >
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {arrow && (
        <mesh position={arrow.position} quaternion={arrow.quaternion}>
          <coneGeometry args={[0.26, 0.72, 10]} />
          <meshBasicMaterial
            color={style.color}
            transparent
            opacity={emphasis === 'dim' ? 0.15 : 0.85}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}

      {/*
        The label is always on, never hover-only. A wall of unlabelled coloured
        string tells you that things are connected and nothing about how — which
        is the difference between a diagram and an investigation.
      */}
      <Suspense fallback={null}>
        <Billboard position={midpoint}>
          {/* An opaque chip, not a tint — a label sitting over a photograph
              has to win, or the whole colour scheme means nothing. */}
          <mesh position={[0, 0, -0.01]}>
            <planeGeometry args={[label.length * 0.2 + 0.44, 0.6]} />
            <meshBasicMaterial
              ref={plateRef}
              color="#0b0e15"
              transparent
              opacity={0.95}
              depthWrite={false}
            />
          </mesh>
          <Text
            ref={labelRef as never}
            fontSize={0.34}
            color={style.color}
            anchorX="center"
            anchorY="middle"
            letterSpacing={0.02}
            outlineWidth={0.014}
            outlineColor="#050507"
            outlineOpacity={1}
          >
            {label}
          </Text>
        </Billboard>
      </Suspense>
    </group>
  )
}

/**
 * How far back from a card's centre a string should stop.
 *
 * Cards are taller than they are wide, so a single circle is wrong in both
 * directions. This splits the difference — a little past the half-width, well
 * inside the half-height — which clears the photo on horizontal runs without
 * leaving a gap on vertical ones.
 */
function edgeRadius(node: VoidNode): number {
  const { hw, hh } = cardExtent(node)
  return hw + (hh - hw) * 0.28
}

export const ConnectionLine = memo(ConnectionLineInner)

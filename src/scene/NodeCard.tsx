import { memo, Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Billboard, Text } from '@react-three/drei'
import { Color, Group, MeshBasicMaterial, Vector3 } from 'three'
import { colorFor, descriptorFor } from '@/core/nodeTypes'
import type { VoidNode } from '@/core/types'
import { imageForNode } from '@/data/imagery'
import { useGraphStore } from '@/store/useGraphStore'
import { useSessionStore } from '@/store/useSessionStore'
import { useDragPlane } from './useDragPlane'
import { useConnectGesture } from './useConnectGesture'
import { useCardTexture } from './useCardTexture'
import { glowTexture } from './glow'
import { ConnectHandle } from './ConnectHandle'
import { CARD, cardMetrics } from './cardMetrics'

/**
 * An evidence card.
 *
 * A landscape photograph with a case label printed beneath it, and a
 * provenance strip along the bottom: how confident we are and how many sources
 * say so. The confidence marker is not decoration — on a real case the
 * difference between "three sources" and "he said so" is the entire finding.
 *
 * Text is SDF so it stays sharp at any zoom, and the body fades out with
 * distance so the overview reads as photographs and names rather than a wall
 * of paragraphs.
 */

interface Props {
  node: VoidNode
  selected: boolean
  emphasis: 'none' | 'lit' | 'dim'
  groupColor?: string
  highlighted?: boolean
  connectSource?: boolean
  connectCandidate?: boolean
  step?: number
}

const CONFIDENCE_GLYPH = { weak: '○○○', normal: '●●○', strong: '●●●' } as const

function summarise(text: string, limit = 96): string {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (clean.length <= limit) return clean
  const cut = clean.slice(0, limit)
  const lastSpace = cut.lastIndexOf(' ')
  return `${cut.slice(0, lastSpace > 36 ? lastSpace : limit)}…`
}

function NodeCardInner({
  node,
  selected,
  emphasis,
  groupColor,
  highlighted = false,
  connectSource = false,
  connectCandidate = false,
  step,
}: Props) {
  const groupRef = useRef<Group>(null)
  const cardRef = useRef<Group>(null)
  const frameMat = useRef<MeshBasicMaterial>(null)
  const photoMat = useRef<MeshBasicMaterial>(null)
  const plateMat = useRef<MeshBasicMaterial>(null)
  const footMat = useRef<MeshBasicMaterial>(null)
  const glowMat = useRef<MeshBasicMaterial>(null)

  const [hovered, setHovered] = useState(false)
  const dragging = useRef(false)

  const descriptor = descriptorFor(node.type)
  const accent = colorFor(node.type, node.color)
  const frameColor = useMemo(
    () => new Color(groupColor ?? accent),
    [accent, groupColor],
  )

  const m = useMemo(() => cardMetrics(node), [node])

  const url =
    node.imageUrl ?? imageForNode(node.type, node.id + node.title, accent)
  const texture = useCardTexture(url)

  const summary = useMemo(() => summarise(node.description), [node.description])

  // Provenance reads off the facts when they exist, and degrades gracefully
  // to the node's own strength when the case has not been sourced yet.
  const provenance = useMemo(() => {
    const sources = new Set<string>()
    let best: 'weak' | 'normal' | 'strong' = 'weak'
    const rank = { weak: 0, normal: 1, strong: 2 }

    for (const fact of node.facts) {
      for (const s of fact.sources) sources.add(s.label)
      if (rank[fact.confidence] > rank[best]) best = fact.confidence
    }

    return {
      count: sources.size,
      confidence: node.facts.length > 0 ? best : 'normal',
    }
  }, [node.facts])

  const { begin, move } = useDragPlane()
  const gl = useThree((s) => s.gl)
  const controls = useThree((s) => s.controls) as { enabled: boolean } | null

  const moveNode = useGraphStore((s) => s.moveNode)
  const select = useSessionStore((s) => s.select)
  const setHoveredId = useSessionStore((s) => s.setHovered)
  const setDragging = useSessionStore((s) => s.setDragging)
  const setFocused = useSessionStore((s) => s.setFocused)
  const flyTo = useSessionStore((s) => s.flyTo)
  const openContextMenu = useSessionStore((s) => s.openContextMenu)
  const completeConnect = useSessionStore((s) => s.completeConnect)
  const beginConnectDrag = useConnectGesture(node.id)

  const phase = useMemo(() => Math.random() * Math.PI * 2, [])
  const ghost = node.proposed === true

  useFrame((state, delta) => {
    const group = groupRef.current
    const card = cardRef.current
    if (!group || !card) return

    group.position.set(node.position[0], node.position[1], node.position[2])
    if (!dragging.current) {
      group.position.y += Math.sin(state.clock.elapsedTime * 0.6 + phase) * 0.015
    }

    const dim = emphasis === 'dim'
    const lit = emphasis === 'lit'
    const emphasised = selected || connectSource || highlighted
    const k = 1 - Math.pow(0.001, delta)

    const wanted = emphasised ? 1.08 : hovered || connectCandidate ? 1.04 : 1
    card.scale.setScalar(card.scale.x + (wanted - card.scale.x) * k)

    const pulse =
      highlighted || connectCandidate
        ? 0.35 + Math.abs(Math.sin(state.clock.elapsedTime * 3)) * 0.65
        : 0

    const faded = dim && !connectCandidate

    if (photoMat.current) {
      const t = faded ? 0.16 : ghost ? 0.4 : 1
      photoMat.current.opacity += (t - photoMat.current.opacity) * k
    }
    if (plateMat.current) {
      const t = faded ? 0.28 : ghost ? 0.55 : 0.99
      plateMat.current.opacity += (t - plateMat.current.opacity) * k
    }
    if (footMat.current) {
      const t = faded ? 0.2 : 0.75
      footMat.current.opacity += (t - footMat.current.opacity) * k
    }
    if (frameMat.current) {
      const t = emphasised ? 1 : hovered ? 0.95 : lit ? 0.9 : faded ? 0.14 : 0.72
      frameMat.current.opacity += (t - frameMat.current.opacity) * k
    }
    if (glowMat.current) {
      const t = emphasised ? 0.3 : hovered ? 0.18 : pulse * 0.28
      glowMat.current.opacity += (t - glowMat.current.opacity) * k
    }
  })

  const onPointerOver = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation()
      setHovered(true)
      setHoveredId(node.id)
      gl.domElement.style.cursor = useSessionStore.getState().connectFrom
        ? 'crosshair'
        : 'grab'
    },
    [gl, node.id, setHoveredId],
  )

  const onPointerOut = useCallback(() => {
    setHovered(false)
    setHoveredId(null)
    gl.domElement.style.cursor = 'auto'
  }, [gl, setHoveredId])

  const onPointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      if (event.button !== 0) return
      const native = event.nativeEvent

      if (native.shiftKey) {
        beginConnectDrag(event, [event.point.x, event.point.y, event.point.z])
        return
      }

      event.stopPropagation()
      ;(event.target as Element | null)?.setPointerCapture?.(native.pointerId)
      if (controls) controls.enabled = false

      begin(node.position, native, event.point)
      dragging.current = true
      setDragging(node.id)
      gl.domElement.style.cursor = 'grabbing'

      let moved = false
      const startX = native.clientX
      const startY = native.clientY

      const onMove = (e: PointerEvent) => {
        if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 3) return
        moved = true
        const next = move(e)
        if (next) moveNode(node.id, next)
      }

      const onUp = (e: PointerEvent) => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        dragging.current = false
        setDragging(null)
        gl.domElement.style.cursor =
          useSessionStore.getState().hoveredId === node.id ? 'grab' : 'auto'

        if (moved) return
        if (useSessionStore.getState().connectFrom) {
          completeConnect(node.id, { x: e.clientX, y: e.clientY })
          return
        }
        select(node.id, e.metaKey || e.ctrlKey)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
    },
    [
      begin, beginConnectDrag, completeConnect, controls, gl, move, moveNode,
      node.id, node.position, select, setDragging,
    ],
  )

  const onDoubleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      select(node.id)
      setFocused(node.id)
      flyTo(node.position, Math.max(m.w * 4.5, 9))
    },
    [flyTo, m.w, node.id, node.position, select, setFocused],
  )

  const onContextMenu = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      event.nativeEvent.preventDefault()
      select(node.id)
      openContextMenu({
        x: event.nativeEvent.clientX,
        y: event.nativeEvent.clientY,
        nodeId: node.id,
        world: node.position,
      })
    },
    [node.id, node.position, openContextMenu, select],
  )

  const faded = emphasis === 'dim' && !connectCandidate

  return (
    <group ref={groupRef} position={node.position}>
      <Billboard ref={cardRef}>
        <mesh position={[0, 0, -0.06]} renderOrder={-2}>
          <planeGeometry args={[m.w * 2.4, m.h * 2.4]} />
          <meshBasicMaterial
            map={glowTexture()}
            ref={glowMat}
            color={frameColor}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Frame around the whole card. Also the hit target. */}
        <mesh
          position={[0, 0, -0.03]}
          onPointerOver={onPointerOver}
          onPointerOut={onPointerOut}
          onPointerDown={onPointerDown}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={onDoubleClick}
          onContextMenu={onContextMenu}
        >
          <planeGeometry args={[m.w + m.border * 2, m.h + m.border * 2]} />
          <meshBasicMaterial
            ref={frameMat}
            color={frameColor}
            transparent
            opacity={0.72}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* Label plate. Lifted well off the void or the print vanishes. */}
        <mesh position={[0, m.plateY, -0.015]}>
          <planeGeometry args={[m.w, m.plateH]} />
          <meshBasicMaterial
            ref={plateMat}
            color={CARD.plate}
            transparent
            opacity={0.99}
            depthWrite={false}
          />
        </mesh>

        {/* Provenance strip. */}
        <mesh position={[0, m.footY, -0.012]}>
          <planeGeometry args={[m.w, m.footH]} />
          <meshBasicMaterial
            ref={footMat}
            color={CARD.foot}
            transparent
            opacity={0.75}
            depthWrite={false}
          />
        </mesh>

        {texture && (
          <mesh position={[0, m.photoY, -0.01]}>
            <planeGeometry args={[m.w, m.photoH]} />
            <meshBasicMaterial
              ref={photoMat}
              map={texture}
              transparent
              opacity={1}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        )}

        <Suspense fallback={null}>
          <CardType
            label={ghost ? 'PROPOSED' : descriptor.label.toUpperCase()}
            color={ghost ? CARD.accent : frameColor.getStyle()}
            x={-m.w / 2 + m.pad}
            y={m.photoY + m.photoH / 2 - m.pad * 0.9}
            size={m.w * 0.045}
            faded={faded}
          />
          <CardTitle
            title={node.title || 'Untitled'}
            x={-m.w / 2 + m.pad}
            y={m.plateTop - m.pad}
            width={m.w - m.pad * 2}
            size={m.w * 0.072}
            faded={faded}
          />
          <CardBody
            summary={summary}
            x={-m.w / 2 + m.pad}
            y={m.plateTop - m.pad - m.w * 0.115}
            width={m.w - m.pad * 2}
            size={m.w * 0.045}
            faded={faded}
          />
          <CardFooter
            confidence={CONFIDENCE_GLYPH[provenance.confidence]}
            confidenceColor={
              provenance.confidence === 'strong'
                ? CARD.teal
                : provenance.confidence === 'normal'
                  ? CARD.amber
                  : CARD.dimText
            }
            sources={
              provenance.count === 0
                ? 'unsourced'
                : `${provenance.count} source${provenance.count === 1 ? '' : 's'}`
            }
            date={node.date ? node.date.slice(0, 10) : ''}
            x={-m.w / 2 + m.pad}
            right={m.w / 2 - m.pad}
            y={m.footY}
            size={m.w * 0.04}
            faded={faded}
          />
        </Suspense>

        {step !== undefined && !ghost && (
          <group
            position={[m.w / 2 - m.pad - m.w * 0.035, m.photoY + m.photoH / 2 - m.pad, 0.04]}
          >
            <mesh>
              <circleGeometry args={[m.w * 0.055, 20]} />
              <meshBasicMaterial color="#f8fafc" toneMapped={false} />
            </mesh>
            <Suspense fallback={null}>
              <Text
                position={[0, 0, 0.01]}
                fontSize={m.w * 0.062}
                color="#0a0c12"
                anchorX="center"
                anchorY="middle"
              >
                {String(step)}
              </Text>
            </Suspense>
          </group>
        )}
      </Billboard>

      <ConnectHandle
        nodeId={node.id}
        radius={m.w * 0.58}
        color={frameColor.getStyle()}
        visible={hovered || selected}
      />
    </group>
  )
}

/** Distance-faded text. One implementation for every line on the card. */
function useTextFade(target: number, extraFade = false, nearFar?: [number, number]) {
  const ref = useRef<{ fillOpacity: number } | null>(null)
  const value = useRef(target)
  const camera = useThree((s) => s.camera)
  const holder = useRef<Group>(null)
  const anchor = useRef(new Vector3())

  useFrame((_, delta) => {
    const k = 1 - Math.pow(0.002, delta)
    let wanted = target

    if (extraFade && nearFar && holder.current) {
      holder.current.getWorldPosition(anchor.current)
      const d = camera.position.distanceTo(anchor.current)
      const [near, far] = nearFar
      wanted *= 1 - Math.min(Math.max((d - near) / (far - near), 0), 1)
    }

    value.current += (wanted - value.current) * k
    if (ref.current) ref.current.fillOpacity = value.current
  })

  return { ref, holder }
}

const CardType = memo(function CardType(p: {
  label: string; color: string; x: number; y: number; size: number; faded: boolean
}) {
  const { ref, holder } = useTextFade(p.faded ? 0.12 : 0.92, true, [26, 60])
  return (
    <group ref={holder}>
      <Text
        ref={ref as never}
        position={[p.x, p.y, 0.03]}
        fontSize={p.size}
        color={p.color}
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.16}
        outlineWidth={p.size * 0.09}
        outlineColor="#050507"
        outlineOpacity={0.95}
      >
        {p.label}
      </Text>
    </group>
  )
})

/**
 * The name. Holds a minimum on-screen size as the camera pulls back — the
 * thing that lets you read the whole wall from a standing distance instead of
 * seeing a grid of grey rectangles.
 */
const CardTitle = memo(function CardTitle(p: {
  title: string; x: number; y: number; width: number; size: number; faded: boolean
}) {
  const { ref } = useTextFade(p.faded ? 0.14 : 1)
  const scaler = useRef<Group>(null)
  const camera = useThree((s) => s.camera)
  const anchor = useRef(new Vector3())

  useFrame((_, delta) => {
    const g = scaler.current
    if (!g) return
    g.getWorldPosition(anchor.current)
    const d = camera.position.distanceTo(anchor.current)
    const boost = Math.min(Math.max(d / (p.width * 7), 1), 2.3)
    const k = 1 - Math.pow(0.002, delta)
    g.scale.setScalar(g.scale.x + (boost - g.scale.x) * k)
  })

  return (
    <group ref={scaler} position={[p.x, p.y, 0.03]}>
      <Text
        ref={ref as never}
        fontSize={p.size}
        color="#f1f5f9"
        anchorX="left"
        anchorY="top"
        maxWidth={p.width}
        lineHeight={1.16}
        outlineWidth={p.size * 0.05}
        outlineColor="#050507"
        outlineOpacity={0.92}
      >
        {p.title}
      </Text>
    </group>
  )
})

const CardBody = memo(function CardBody(p: {
  summary: string; x: number; y: number; width: number; size: number; faded: boolean
}) {
  const { ref, holder } = useTextFade(p.faded ? 0.1 : 0.95, true, [24, 52])
  return (
    <group ref={holder}>
      <Text
        ref={ref as never}
        position={[p.x, p.y, 0.03]}
        fontSize={p.size}
        color="#dde5ef"
        anchorX="left"
        anchorY="top"
        maxWidth={p.width}
        lineHeight={1.4}
        outlineWidth={p.size * 0.05}
        outlineColor="#050507"
        outlineOpacity={0.85}
      >
        {p.summary}
      </Text>
    </group>
  )
})

const CardFooter = memo(function CardFooter(p: {
  confidence: string; confidenceColor: string; sources: string; date: string
  x: number; right: number; y: number; size: number; faded: boolean
}) {
  const { ref, holder } = useTextFade(p.faded ? 0.12 : 0.85, true, [26, 58])
  const dateFade = useTextFade(p.faded ? 0.1 : 0.6, true, [26, 58])

  return (
    <group ref={holder}>
      <Text
        position={[p.x, p.y, 0.03]}
        fontSize={p.size * 0.9}
        color={p.confidenceColor}
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.06}
      >
        {p.confidence}
      </Text>
      <Text
        ref={ref as never}
        position={[p.x + p.size * 3.4, p.y, 0.03]}
        fontSize={p.size}
        color="#8b98ab"
        anchorX="left"
        anchorY="middle"
      >
        {p.sources}
      </Text>
      {p.date && (
        <Text
          ref={dateFade.ref as never}
          position={[p.right, p.y, 0.03]}
          fontSize={p.size}
          color="#8b98ab"
          anchorX="right"
          anchorY="middle"
        >
          {p.date}
        </Text>
      )}
    </group>
  )
})

export const NodeCard = memo(NodeCardInner)

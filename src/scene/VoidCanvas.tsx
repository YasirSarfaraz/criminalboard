import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Preload } from '@react-three/drei'
import { ACESFilmicToneMapping, Fog } from 'three'
import { CameraRig } from './CameraRig'
import { GraphScene } from './GraphScene'
import { Starfield } from './Starfield'
import { BackdropCatcher, CanvasInteractions } from './CanvasInteractions'

/**
 * The 3D root.
 *
 * There is deliberately no post-processing pass. `@react-three/postprocessing`
 * takes rendering over from R3F at priority 1, and in this version combination
 * the canvas stays black on a cold load until something triggers a resize —
 * not something to ship. Glow is instead drawn per node as an additive sprite
 * (see `glow.ts`), which is cheaper, never fights the render loop, and lights
 * exactly the nodes we intend rather than whatever happens to be bright.
 * The vignette is a CSS overlay in `App.tsx`.
 */
export function VoidCanvas() {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      // Framed to stand in front of the wall, not to contain a cloud.
      camera={{ position: [0, 0.5, 41], fov: 50, near: 0.1, far: 1200 }}
      onCreated={({ scene, gl }) => {
        gl.setClearColor('#050507', 1)
        // Fog does the heavy lifting for depth: distant nodes recede into the
        // background colour instead of hanging in space at full contrast.
        scene.fog = new Fog('#050507', 130, 430)
      }}
    >
      <Suspense fallback={null}>
        <hemisphereLight args={['#334155', '#050507', 0.45]} />
        <ambientLight intensity={0.18} />

        {/* Key light, cool. Sits high and to the left. */}
        <directionalLight position={[14, 20, 12]} intensity={0.75} color="#cbd5e1" />
        {/* Fill, weak and cool — keeps shadowed faces from going pure black. */}
        <directionalLight position={[-16, -8, -10]} intensity={0.28} color="#7dd3fc" />

        <Starfield />
        <BackdropCatcher />
        <GraphScene />

        <CameraRig />
        <CanvasInteractions />

        <Preload all />
      </Suspense>

      {/*
        Deliberately no <AdaptiveEvents />. It disables raycasting whenever R3F
        regresses performance — which a camera move or a node drag does — and
        that silently breaks the connect gesture: the pointer passes over the
        target node, no pointerover fires, the draft never acquires a target,
        and the drop is discarded. Hit-testing a few hundred objects is cheap;
        losing the core interaction is not.
      */}
    </Canvas>
  )
}

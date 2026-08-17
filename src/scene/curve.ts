import { QuadraticBezierCurve3, Vector3 } from 'three'
import type { Vec3 } from '@/core/types'

/**
 * Connections bow outward slightly instead of running dead straight.
 *
 * Two reasons. Straight lines between clustered nodes overlap into an
 * unreadable mess, and a gentle arc reads as a deliberate relationship rather
 * than an accident of geometry. The bow is perpendicular to the connection and
 * scales with length, so short links stay nearly straight.
 */

const BOW = 0.14

const a = new Vector3()
const b = new Vector3()
const mid = new Vector3()
const direction = new Vector3()
const perpendicular = new Vector3()
const up = new Vector3(0, 1, 0)

/**
 * @param trimSource how far to pull the start back, in world units
 * @param trimTarget how far to pull the end back
 *
 * Trimming matters more than it sounds. Centre-to-centre lines disappear under
 * both cards, so you cannot see which card a string actually leaves from, the
 * arrowhead ends up buried, and the midpoint label drifts over a photograph.
 * Stopping at the card edge makes every string traceable end to end.
 */
export function connectionPoints(
  source: Vec3,
  target: Vec3,
  segments = 28,
  trimSource = 0,
  trimTarget = 0,
): Vector3[] {
  a.set(source[0], source[1], source[2])
  b.set(target[0], target[1], target[2])

  if (trimSource > 0 || trimTarget > 0) {
    const span = b.clone().sub(a)
    const length = span.length()

    // Never trim so hard the line inverts on a very short edge.
    if (length > trimSource + trimTarget + 0.4) {
      const unit = span.divideScalar(length)
      a.addScaledVector(unit, trimSource)
      b.addScaledVector(unit, -trimTarget)
    }
  }

  mid.addVectors(a, b).multiplyScalar(0.5)
  direction.subVectors(b, a)

  const length = direction.length()
  if (length < 0.0001) return [a.clone(), b.clone()]

  direction.normalize()

  // Cross with world up, unless the link is near-vertical, in which case pick
  // any stable perpendicular so the arc does not flip about wildly.
  perpendicular.crossVectors(direction, up)
  if (perpendicular.lengthSq() < 0.001) {
    perpendicular.set(1, 0, 0)
  }
  perpendicular.normalize().multiplyScalar(length * BOW)

  const control = mid.clone().add(perpendicular)
  const curve = new QuadraticBezierCurve3(a.clone(), control, b.clone())

  return curve.getPoints(segments)
}

/** Midpoint of the bowed curve — where the relationship label sits. */
export function connectionMidpoint(source: Vec3, target: Vec3): Vec3 {
  const points = connectionPoints(source, target, 2)
  const centre = points[1] ?? points[0]
  return centre ? [centre.x, centre.y, centre.z] : [0, 0, 0]
}

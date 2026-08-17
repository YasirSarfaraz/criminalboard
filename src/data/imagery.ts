/**
 * Procedurally generated evidence imagery, as self-contained SVG data URIs.
 *
 * A detective board needs pictures — a wall of bare labels reads as a diagram,
 * not an investigation. But shipping real photographs means bundling megabytes
 * and depending on the network, so these are drawn instead: deterministic from
 * a seed string, muted enough to sit inside a dark scene, and deliberately
 * abstract. They should read as *evidence* at a glance without pretending to
 * be a specific real person or place.
 */

import type { NodeType } from '@/core/types'

/** Small deterministic PRNG so the same seed always yields the same image. */
function makeRandom(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const encode = (svg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`

/** Shared film treatment: grain, vignette, and a cold archival tint. */
function defs(id: string, tint: string): string {
  return `
    <defs>
      <linearGradient id="sky${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${tint}" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#05070c" stop-opacity="0.95"/>
      </linearGradient>
      <radialGradient id="vig${id}" cx="50%" cy="45%" r="70%">
        <stop offset="55%" stop-color="#000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.72"/>
      </radialGradient>
      <filter id="grain${id}">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" result="n"/>
        <feColorMatrix in="n" type="saturate" values="0"/>
        <feComponentTransfer><feFuncA type="linear" slope="0.14"/></feComponentTransfer>
        <feBlend in2="SourceGraphic" mode="overlay"/>
      </filter>
    </defs>`
}

/**
 * An anonymous figure — the shape of a person, never a likeness.
 * Silhouette against a lit backdrop, the way a surveillance still reads.
 */
export function portrait(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const tints = ['#1e3a5f', '#2a2f4a', '#3a2f3f', '#1f3a3a'] as const
  const tint = tints[Math.floor(rnd() * tints.length)] ?? tints[0]
  const shoulder = 128 + rnd() * 26
  const headR = 27 + rnd() * 6
  const headY = 96 + rnd() * 8
  const lean = (rnd() - 0.5) * 10

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, tint)}
      <rect width="256" height="256" fill="url(#sky${id})"/>
      <g transform="translate(${lean} 0)" fill="#05070c" fill-opacity="0.92">
        <circle cx="128" cy="${headY}" r="${headR}"/>
        <path d="M ${128 - shoulder / 2} 256 Q 128 ${headY + headR + 18} ${128 + shoulder / 2} 256 Z"/>
      </g>
      <rect width="256" height="256" fill="url(#vig${id})"/>
      <rect width="256" height="256" filter="url(#grain${id})" fill="none"/>
      <rect x="0.5" y="0.5" width="255" height="255" fill="none" stroke="#8ea6c8" stroke-opacity="0.18"/>
    </svg>`)
}

/** A document: ruled lines, a redaction bar or two, a stamp. */
export function documentImage(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const lines: string[] = []
  let y = 46

  while (y < 226) {
    const w = 40 + rnd() * 150
    const redacted = rnd() < 0.22
    lines.push(
      `<rect x="34" y="${y}" width="${w}" height="${redacted ? 9 : 5}" rx="1" fill="${
        redacted ? '#0a0c12' : '#93a4bd'
      }" fill-opacity="${redacted ? 0.95 : 0.5}"/>`,
    )
    y += 13 + rnd() * 7
  }

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, '#2a3346')}
      <rect width="256" height="256" fill="#0b0e15"/>
      <rect x="22" y="18" width="212" height="220" rx="2" fill="#dfe6f0" fill-opacity="0.09" stroke="#93a4bd" stroke-opacity="0.22"/>
      <rect x="34" y="30" width="96" height="7" rx="1" fill="#cbd7e8" fill-opacity="0.7"/>
      ${lines.join('')}
      <g transform="translate(150 196) rotate(-12)">
        <rect width="76" height="26" rx="3" fill="none" stroke="#f43f5e" stroke-opacity="0.55" stroke-width="2"/>
        <text x="38" y="18" font-family="monospace" font-size="12" fill="#f43f5e" fill-opacity="0.62" text-anchor="middle">EXHIBIT</text>
      </g>
      <rect width="256" height="256" fill="url(#vig${id})"/>
    </svg>`)
}

/** A place: abstract streets and a marked position. */
export function mapImage(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const roads: string[] = []

  for (let i = 0; i < 7; i++) {
    const horizontal = rnd() < 0.5
    const p = 24 + rnd() * 208
    roads.push(
      horizontal
        ? `<line x1="0" y1="${p}" x2="256" y2="${p}" stroke="#8ea6c8" stroke-opacity="${0.1 + rnd() * 0.16}" stroke-width="${1 + rnd() * 3}"/>`
        : `<line x1="${p}" y1="0" x2="${p}" y2="256" stroke="#8ea6c8" stroke-opacity="${0.1 + rnd() * 0.16}" stroke-width="${1 + rnd() * 3}"/>`,
    )
  }

  const mx = 70 + rnd() * 116
  const my = 70 + rnd() * 116

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, '#12303a')}
      <rect width="256" height="256" fill="#070b11"/>
      <rect width="256" height="256" fill="url(#sky${id})" opacity="0.5"/>
      ${roads.join('')}
      <circle cx="${mx}" cy="${my}" r="26" fill="none" stroke="#5eead4" stroke-opacity="0.35"/>
      <circle cx="${mx}" cy="${my}" r="12" fill="none" stroke="#5eead4" stroke-opacity="0.6"/>
      <circle cx="${mx}" cy="${my}" r="3" fill="#5eead4"/>
      <rect width="256" height="256" fill="url(#vig${id})"/>
      <rect x="0.5" y="0.5" width="255" height="255" fill="none" stroke="#5eead4" stroke-opacity="0.16"/>
    </svg>`)
}

/** A surveillance frame: timestamp bar, scan lines, a subject blur. */
export function surveillanceImage(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const scan: string[] = []

  for (let y = 0; y < 256; y += 4) {
    scan.push(
      `<line x1="0" y1="${y}" x2="256" y2="${y}" stroke="#000" stroke-opacity="0.22"/>`,
    )
  }

  const fx = 80 + rnd() * 96
  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, '#1b2b1f')}
      <rect width="256" height="256" fill="#080c09"/>
      <rect width="256" height="256" fill="url(#sky${id})" opacity="0.7"/>
      <rect x="20" y="150" width="216" height="106" fill="#0c1410" fill-opacity="0.8"/>
      <g fill="#05070c" fill-opacity="0.85">
        <circle cx="${fx}" cy="150" r="17"/>
        <path d="M ${fx - 34} 236 Q ${fx} 176 ${fx + 34} 236 Z"/>
      </g>
      ${scan.join('')}
      <rect x="0" y="0" width="256" height="20" fill="#000" fill-opacity="0.55"/>
      <text x="8" y="14" font-family="monospace" font-size="11" fill="#86efac" fill-opacity="0.75">CAM 04</text>
      <text x="248" y="14" font-family="monospace" font-size="11" fill="#86efac" fill-opacity="0.75" text-anchor="end">02:14:07</text>
      <rect width="256" height="256" fill="url(#vig${id})"/>
    </svg>`)
}

/**
 * An index card — the handwritten note pinned between the photographs.
 *
 * Everything on a real board that is not a photograph is a card: a question, a
 * theory, a task. Giving those a paper texture rather than a picture keeps the
 * distinction between *evidence* and *thinking* legible across the room.
 */
export function indexCard(seed: string, accent: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const lines: string[] = []
  let y = 92

  while (y < 210) {
    lines.push(
      `<rect x="34" y="${y}" width="${60 + rnd() * 150}" height="4" rx="2" fill="#2b3242" fill-opacity="0.55"/>`,
    )
    y += 20
  }

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, '#3a3a34')}
      <rect width="256" height="256" fill="#cfc6b0"/>
      <rect width="256" height="256" fill="#e8e0cc" opacity="0.55"/>
      <line x1="0" y1="70" x2="256" y2="70" stroke="${accent}" stroke-opacity="0.5" stroke-width="3"/>
      ${lines.join('')}
      <rect width="256" height="256" fill="url(#vig${id})" opacity="0.5"/>
      <rect width="256" height="256" filter="url(#grain${id})" fill="none"/>
    </svg>`)
}

/** A financial trail: bars and a spike, like a transaction chart. */
export function ledgerImage(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const bars: string[] = []

  for (let i = 0; i < 18; i++) {
    const spike = i === 13
    const h = spike ? 150 : 12 + rnd() * 54
    bars.push(
      `<rect x="${20 + i * 12}" y="${226 - h}" width="7" height="${h}" fill="${spike ? '#fbbf24' : '#93a4bd'}" fill-opacity="${spike ? 0.85 : 0.32}"/>`,
    )
  }

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
      ${defs(id, '#2b2718')}
      <rect width="256" height="256" fill="#0a0b0e"/>
      <rect width="256" height="256" fill="url(#sky${id})" opacity="0.45"/>
      ${bars.join('')}
      <line x1="12" y1="226" x2="244" y2="226" stroke="#93a4bd" stroke-opacity="0.35"/>
      <rect width="256" height="256" fill="url(#vig${id})"/>
      <rect x="0.5" y="0.5" width="255" height="255" fill="none" stroke="#fbbf24" stroke-opacity="0.14"/>
    </svg>`)
}

/**
 * Every card on the wall carries a picture.
 *
 * A node with no image would read as a hole in the board, so one is derived
 * from its type and title. Deterministic, so a given node always looks the
 * same across reloads and its face becomes something you recognise.
 */
export function imageForNode(
  type: NodeType,
  seed: string,
  accent: string,
): string {
  switch (type) {
    case 'person':
      // A file card, not an invented face. For a named real person a
      // generated portrait is a fabricated likeness on an evidence board.
      return personnelCard(seed, initialsOf(seed), accent)
    case 'event':
    case 'image':
      return surveillanceImage(seed)
    case 'location':
      return mapImage(seed)
    case 'document':
    case 'website':
      return documentImage(seed)
    case 'organization':
      return ledgerImage(seed)
    default:
      return indexCard(seed, accent)
  }
}

/**
 * A personnel file card.
 *
 * Used in place of a portrait for real, named people. Inventing a face for
 * someone who actually existed puts a fabricated likeness on an evidence
 * board, which is worse than showing no face at all — so this shows the file
 * itself: a monogram, a redaction bar, and a reference number.
 */
export function personnelCard(seed: string, initials: string, accent: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const ref = String(Math.floor(rnd() * 9000) + 1000)

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      ${defs(id, "#1c2333")}
      <rect width="320" height="200" fill="#0c1018"/>
      <rect width="320" height="200" fill="url(#sky${id})" opacity="0.55"/>
      <rect x="14" y="14" width="292" height="172" fill="none" stroke="${accent}" stroke-opacity="0.28"/>
      <g transform="translate(30 40)">
        <rect width="76" height="94" rx="2" fill="${accent}" fill-opacity="0.12" stroke="${accent}" stroke-opacity="0.4"/>
        <text x="38" y="58" font-family="Georgia, serif" font-size="30" fill="${accent}" fill-opacity="0.85" text-anchor="middle">${initials}</text>
      </g>
      <g fill="#9fb0c8" fill-opacity="0.5">
        <rect x="124" y="44" width="150" height="7" rx="1"/>
        <rect x="124" y="62" width="112" height="5" rx="1"/>
        <rect x="124" y="94" width="130" height="5" rx="1"/>
        <rect x="124" y="108" width="96" height="5" rx="1"/>
      </g>
      <rect x="124" y="76" width="86" height="10" fill="#05070c" fill-opacity="0.95"/>
      <text x="30" y="158" font-family="monospace" font-size="11" fill="${accent}" fill-opacity="0.6">FILE ${ref}</text>
      <text x="290" y="158" font-family="monospace" font-size="10" fill="#9fb0c8" fill-opacity="0.45" text-anchor="end">PERSONNEL</text>
      <rect width="320" height="200" fill="url(#vig${id})"/>
      <rect width="320" height="200" filter="url(#grain${id})" fill="none"/>
    </svg>`)
}

/** A reel of magnetic tape — the Nixon recordings, and evidence like them. */
export function tapeReel(seed: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const rings: string[] = []
  for (let r = 22; r < 62; r += 5) {
    rings.push(`<circle cx="160" cy="100" r="${r}" fill="none" stroke="#8b6f47" stroke-opacity="${0.18 + rnd() * 0.2}"/>`)
  }

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      ${defs(id, "#2a2418")}
      <rect width="320" height="200" fill="#0a0b0d"/>
      <rect width="320" height="200" fill="url(#sky${id})" opacity="0.6"/>
      <circle cx="160" cy="100" r="66" fill="#1a140c" stroke="#8b6f47" stroke-opacity="0.45"/>
      ${rings.join("")}
      <circle cx="160" cy="100" r="15" fill="#0a0b0d" stroke="#c9a227" stroke-opacity="0.5"/>
      <circle cx="160" cy="100" r="4" fill="#c9a227" fill-opacity="0.7"/>
      <rect x="0" y="0" width="320" height="20" fill="#000" fill-opacity="0.5"/>
      <text x="10" y="14" font-family="monospace" font-size="11" fill="#c9a227" fill-opacity="0.8">EXECUTIVE OFFICE — REEL</text>
      <rect width="320" height="200" fill="url(#vig${id})"/>
      <rect width="320" height="200" filter="url(#grain${id})" fill="none"/>
    </svg>`)
}

/** A newspaper front page. */
export function newsprint(seed: string, headline: string): string {
  const rnd = makeRandom(seed)
  const id = Math.floor(rnd() * 9999).toString(36)
  const cols: string[] = []
  for (let c = 0; c < 3; c++) {
    for (let y = 108; y < 186; y += 8) {
      cols.push(`<rect x="${20 + c * 96}" y="${y}" width="${52 + rnd() * 34}" height="3" fill="#2b2a26" fill-opacity="0.5"/>`)
    }
  }
  const safe = headline.replace(/&/g, "&amp;").replace(/</g, "&lt;")

  return encode(`
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      ${defs(id, "#3a382e")}
      <rect width="320" height="200" fill="#d8d2c2"/>
      <line x1="14" y1="34" x2="306" y2="34" stroke="#2b2a26" stroke-opacity="0.5" stroke-width="2"/>
      <text x="160" y="26" font-family="Georgia, serif" font-size="13" fill="#2b2a26" fill-opacity="0.75" text-anchor="middle" letter-spacing="3">THE WASHINGTON POST</text>
      <text x="160" y="76" font-family="Georgia, serif" font-size="21" font-weight="bold" fill="#171613" text-anchor="middle">${safe}</text>
      <line x1="14" y1="94" x2="306" y2="94" stroke="#2b2a26" stroke-opacity="0.35"/>
      ${cols.join("")}
      <rect width="320" height="200" fill="url(#vig${id})" opacity="0.45"/>
      <rect width="320" height="200" filter="url(#grain${id})" fill="none"/>
    </svg>`)
}

/** Initials for a personnel card, derived from the entity's own title. */
function initialsOf(seed: string): string {
  const words = seed
    .replace(/^[a-z0-9_]+/, '')
    .replace(/["'“”]/g, '')
    .split(/[\s—–-]+/)
    .filter((w) => /^[A-Za-z]/.test(w))
  const letters = words.slice(0, 3).map((w) => (w[0] ?? '').toUpperCase())
  return letters.join('') || '—'
}

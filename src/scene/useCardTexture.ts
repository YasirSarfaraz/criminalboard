import { useEffect, useState } from 'react'
import { SRGBColorSpace, Texture, TextureLoader } from 'three'

/**
 * Loads a card's photograph.
 *
 * Deliberately imperative rather than suspense-based. `useTexture` turns one
 * unreachable URL — and users will paste them — into a thrown error that takes
 * the whole canvas down with it. Here a failure means one card renders without
 * its picture, which is a blemish rather than an outage.
 *
 * Textures are cached by URL: the generated evidence images are shared across
 * cards of the same type, and decoding each one per card would be waste.
 */
const cache = new Map<string, Texture>()

export function useCardTexture(url: string): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(
    () => cache.get(url) ?? null,
  )

  useEffect(() => {
    const cached = cache.get(url)
    if (cached) {
      setTexture(cached)
      return
    }

    let cancelled = false
    const loader = new TextureLoader()
    loader.setCrossOrigin('anonymous')

    loader.load(
      url,
      (loaded) => {
        loaded.colorSpace = SRGBColorSpace
        // Cards are viewed at a slight angle constantly; without this they
        // smear into mush the moment the camera is not square-on.
        loaded.anisotropy = 4
        cache.set(url, loaded)
        if (cancelled) return
        setTexture(loaded)
      },
      undefined,
      () => {
        if (!cancelled) setTexture(null)
      },
    )

    return () => {
      cancelled = true
    }
  }, [url])

  return texture
}

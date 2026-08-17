import type { AIProvider } from './types'

/**
 * The default provider: does nothing, and says so.
 *
 * `available: false` is what the UI checks before offering any AI affordance,
 * so v1 shows none. Swapping in a real provider is a one-line change here and
 * the features light up on their own.
 */
export const noopProvider: AIProvider = {
  name: 'none',
  available: false,
}

let active: AIProvider = noopProvider

export function getAIProvider(): AIProvider {
  return active
}

export function setAIProvider(provider: AIProvider): void {
  active = provider
}

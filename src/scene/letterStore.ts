import { useSyncExternalStore } from 'react'

/**
 * Small shared state for the letters, so the 3D scene and the HTML buttons can talk to each other.
 * - hasDragged: someone has grabbed a letter at least once (stops the drag demo)
 * - moved: how many letters are currently out of place (shows the reset button)
 * - resetVersion: goes up by one every time "Reset" is pressed
 * - cursor: what the custom cursor should show ('none', 'drag' over a letter, 'throw' while holding one)
 */
export type CursorMode = 'none' | 'drag' | 'throw'

interface State {
  hasDragged: boolean
  moved: number
  resetVersion: number
  cursor: CursorMode
}

let state: State = { hasDragged: false, moved: 0, resetVersion: 0, cursor: 'none' }
const listeners = new Set<() => void>()

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

export const letterStore = {
  get: () => state,
  markDragged: () => !state.hasDragged && set({ hasDragged: true }),
  addMoved: (n: number) => set({ moved: Math.max(0, state.moved + n) }),
  reset: () => set({ resetVersion: state.resetVersion + 1 }),
  setCursor: (cursor: CursorMode) => state.cursor !== cursor && set({ cursor }),
  subscribe: (l: () => void) => {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}

export function useLetterStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(letterStore.subscribe, () => pick(state))
}

import type { Theme } from '../content'

/** 3D colours for each theme, matching the CSS colours in index.css. */
export const palette: Record<Theme, { letter: string; platform: string; line: string; lineOpacity: number }> = {
  dark: { letter: '#f2f2f0', platform: '#1c1c1e', line: '#ffffff', lineOpacity: 0.15 },
  light: { letter: '#141414', platform: '#dcdcd7', line: '#000000', lineOpacity: 0.15 },
}

/** Size of the wireframe room, in world units. The front (towards the camera) is open. */
export const ROOM = { x: 13, bottom: -4, top: 11, back: -16, front: 7 }

/** The round platform in the middle. Its top surface sits at y = 0. */
export const PLATFORM = { radius: 4.6, height: 0.55 }

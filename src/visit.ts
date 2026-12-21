/**
 * Remembers a visit for the browser tab (sessionStorage), so that leaving the site for a link
 * (GitHub, LinkedIn...) and coming back with the Back button does not replay the intro.
 * Kept: whether the visitor entered with sound, and whether the resume panel was open.
 * Opening the site (typing or clicking its address) or reloading always plays the full intro.
 */
const KEY = 'myverse:visit'

export interface Visit {
  sound: boolean
  resume: boolean
}

/** True when this page load came from the browser's Back or Forward button. */
function cameBack() {
  const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  return nav?.type === 'back_forward'
}

/** The saved visit, but only when coming back with Back/Forward; otherwise null (play the intro). */
export function loadVisit(): Visit | null {
  return cameBack() ? readVisit() : null
}

function readVisit(): Visit | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Visit) : null
  } catch {
    return null // storage blocked (private mode etc.): just play the intro
  }
}

export function saveVisit(patch: Partial<Visit>) {
  try {
    const next = { sound: true, resume: false, ...readVisit(), ...patch }
    sessionStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // ignore: the site still works, it just forgets
  }
}

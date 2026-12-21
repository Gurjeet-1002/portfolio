/**
 * Remembers a visit for as long as the browser tab is open (sessionStorage), so that leaving the
 * site for a link (GitHub, LinkedIn...) and coming back, or reloading, does not replay the intro.
 * Kept: whether the visitor entered with sound, and whether the resume panel was open.
 * A new tab or a new visit gets the full intro again.
 */
const KEY = 'myverse:visit'

export interface Visit {
  sound: boolean
  resume: boolean
}

export function loadVisit(): Visit | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Visit) : null
  } catch {
    return null // storage blocked (private mode etc.): just play the intro
  }
}

export function saveVisit(patch: Partial<Visit>) {
  try {
    const next = { sound: true, resume: false, ...loadVisit(), ...patch }
    sessionStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // ignore: the site still works, it just forgets
  }
}

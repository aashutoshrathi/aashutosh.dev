import { useEffect, useLayoutEffect, useState } from "react"

/**
 * `useLayoutEffect` on the client, `useEffect` on the server (where React
 * warns about layout effects). Used to measure and place the hover card
 * before the browser paints it.
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

/**
 * Subscribe to a CSS media query. The initial value is read during render on
 * the client so the first effect already sees the right answer; on the server
 * it is always false.
 */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = useState(() =>
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia(query).matches
      : false
  )

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return
    const media = window.matchMedia(query)
    const update = () => setMatches(media.matches)

    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [query])

  return matches
}

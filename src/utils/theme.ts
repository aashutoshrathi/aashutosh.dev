export type Theme = "light" | "dark"

export const THEME_STORAGE_KEY = "theme"

export const getStoredTheme = (): Theme | null => {
  if (typeof window === "undefined") return null
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return stored === "light" || stored === "dark" ? stored : null
  } catch {
    return null
  }
}

export const getSystemTheme = (): Theme => {
  if (typeof window === "undefined") return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light"
}

export const getCurrentTheme = (): Theme => {
  if (typeof document === "undefined") return "light"
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light"
}

export const applyTheme = (theme: Theme, persist = true) => {
  if (typeof document === "undefined") return
  document.documentElement.setAttribute("data-theme", theme)
  document.documentElement.classList.remove("light", "dark")
  document.documentElement.classList.add(theme)
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // storage unavailable (private mode, etc.) - theme still applies
    }
  }
}

type ThemeListener = (isDark: boolean) => void

const listeners = new Set<ThemeListener>()
let observer: MutationObserver | null = null
let media: MediaQueryList | null = null
let isDark = false

const readIsDark = (): boolean => {
  if (typeof document === "undefined") return false
  const attr = document.documentElement.getAttribute("data-theme")
  if (attr === "dark" || attr === "light") return attr === "dark"
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
    : false
}

const notify = () => {
  const next = readIsDark()
  if (next === isDark) return
  isDark = next
  listeners.forEach((listener) => listener(next))
}

/**
 * Watch the active theme without each subscriber owning its own observer.
 * Every outbound link renders a favicon that swaps with the theme, so a page
 * with twenty links would otherwise create twenty MutationObservers.
 */
export const subscribeTheme = (listener: ThemeListener): (() => void) => {
  if (typeof window === "undefined") return () => {}

  if (!observer) {
    isDark = readIsDark()
    observer = new MutationObserver(notify)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    })
    media = window.matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", notify)
  }

  listeners.add(listener)
  listener(isDark)

  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    observer?.disconnect()
    observer = null
    media?.removeEventListener("change", notify)
    media = null
  }
}

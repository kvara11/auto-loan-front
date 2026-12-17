export type ThemeMode = "light" | "dark"

const THEME_KEY = "auto-loan.theme"
const PREF_CHANGE_EVENT = "auto-loan-preferences-change"

export function getStoredTheme() {
    if (typeof window === "undefined") return null

    const value = window.localStorage.getItem(THEME_KEY)

    if (value === "light" || value === "dark") {
        return value
    }

    return null
}

export function setStoredTheme(theme: ThemeMode) {
    if (typeof window === "undefined") return

    window.localStorage.setItem(THEME_KEY, theme)
    window.dispatchEvent(new Event(PREF_CHANGE_EVENT))
}

export function applyTheme(theme: ThemeMode) {
    if (typeof document === "undefined") return

    document.documentElement.classList.toggle("dark", theme === "dark")
}

export function subscribePreferenceChanges(callback: () => void) {
    window.addEventListener("storage", callback)
    window.addEventListener(PREF_CHANGE_EVENT, callback)

    return () => {
        window.removeEventListener("storage", callback)
        window.removeEventListener(PREF_CHANGE_EVENT, callback)
    }
}
import type { Theme } from '../storage/storage'

/** With "system", the CSS follows the device's own light or dark setting. */
export function applyTheme(theme: Theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
}

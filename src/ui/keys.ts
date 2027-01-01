/** After a click, the focused button is not something the player chose to press with the keyboard. */
let pointed = false
addEventListener('pointerdown', () => (pointed = true), true)
addEventListener('keydown', (event) => event.key === 'Tab' && (pointed = false), true)

/** The shortcut that was pressed, or null when the key belongs to a field, a focused button or a dialog. */
export function shortcut(event: KeyboardEvent): string | null {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return null
  const focused = document.activeElement
  const slider = focused instanceof HTMLInputElement && focused.type === 'range'
  if (focused instanceof HTMLSelectElement || (focused instanceof HTMLInputElement && !slider)) return null
  if (slider && event.key.startsWith('Arrow')) return null
  if (event.key === ' ') {
    if (event.repeat || (focused instanceof HTMLButtonElement && !pointed)) return null
    // Otherwise the browser also presses the button that was clicked last.
    if (focused instanceof HTMLButtonElement) focused.blur()
  }
  return event.key
}

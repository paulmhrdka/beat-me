import { MediaQuery } from 'svelte/reactivity'

/** The desktop layout. The same width is in the style sheets, which cannot share a constant. */
export const wide = new MediaQuery('min-width: 1000px')

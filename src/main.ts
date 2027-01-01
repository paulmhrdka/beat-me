import { mount } from 'svelte'
import App from './App.svelte'
import type { Data } from './domain/backup'
import { DEFAULT_SETTINGS } from './domain/metronome'
import { loadData } from './storage/db'
import './styles/app.css'

// The metronome still works when storage is unavailable.
const empty: Data = { settings: DEFAULT_SETTINGS, patterns: [], sessions: [], logs: [] }
const data = await loadData().catch(() => empty)
// Asks the browser not to clear the data when space runs low.
void navigator.storage?.persist?.()
mount(App, { target: document.getElementById('app')!, props: { data } })

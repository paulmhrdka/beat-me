import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Data } from '../domain/backup'
import { DEFAULT_SETTINGS, type Settings } from '../domain/metronome'
import type { Pattern } from '../domain/patterns'
import type { LogEntry } from '../domain/progress'
import type { Session } from '../domain/sessions'

interface Schema extends DBSchema {
  settings: { key: 'last'; value: Settings }
  /** Custom patterns only. */
  patterns: { key: string; value: Pattern }
  sessions: { key: string; value: Session }
  logs: { key: string; value: LogEntry }
}

let connection: Promise<IDBPDatabase<Schema>> | undefined
const open = () =>
  openDB<Schema>('paradido', 4, {
    // Each step adds to what the phone already has. Never change a step that has shipped.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) db.createObjectStore('settings')
      if (oldVersion < 2) db.createObjectStore('patterns', { keyPath: 'id' })
      if (oldVersion < 3) db.createObjectStore('sessions', { keyPath: 'id' })
      if (oldVersion < 4) db.createObjectStore('logs', { keyPath: 'id' })
    },
    // Let a newer version in another tab upgrade.
    blocking(_current, _blocked, event) {
      connection = undefined
      ;(event.target as IDBDatabase).close()
    },
  })
const db = () => (connection ??= open())

export async function loadData(): Promise<Data> {
  const store = await db()
  const [settings, patterns, sessions, logs] = await Promise.all([
    store.get('settings', 'last'),
    store.getAll('patterns'),
    store.getAll('sessions'),
    store.getAll('logs'),
  ])
  return { settings: { ...DEFAULT_SETTINGS, ...settings }, patterns, sessions, logs: logs.sort((a, b) => b.date - a.date) }
}

/** Replaces everything, or changes nothing if any part fails. */
export async function replaceData(data: Data): Promise<void> {
  const change = (await db()).transaction(['settings', 'patterns', 'sessions', 'logs'], 'readwrite')
  const lists = (['patterns', 'sessions', 'logs'] as const).flatMap((name) => {
    const store = change.objectStore(name) as unknown as { clear(): Promise<void>; put(item: object): Promise<unknown> }
    return [store.clear(), ...data[name].map((item) => store.put(item))]
  })
  await Promise.all([change.objectStore('settings').put(data.settings, 'last'), ...lists, change.done])
}

export async function saveSettings(settings: Settings): Promise<void> {
  await (await db()).put('settings', settings, 'last')
}

type ListName = 'patterns' | 'sessions' | 'logs'

export async function saveItem<Name extends ListName>(name: Name, item: Schema[Name]['value']): Promise<void> {
  await (await db()).put(name, item)
}

export async function deleteItem(name: ListName, id: string): Promise<void> {
  await (await db()).delete(name, id)
}

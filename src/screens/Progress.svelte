<script lang="ts">
  import { MAX_BPM, MIN_BPM } from '../domain/metronome'
  import { formatDay, records, weeklyBest, type LogEntry } from '../domain/progress'
  import type { Metronome } from '../metronome.svelte'
  import Chart from '../ui/Chart.svelte'
  import ConfirmSheet from '../ui/ConfirmSheet.svelte'
  import Icon from '../ui/Icon.svelte'
  import NumberField from '../ui/NumberField.svelte'
  import Sheet from '../ui/Sheet.svelte'
  import { wide } from '../ui/wide'

  let { metronome, onpractice }: { metronome: Metronome; onpractice: () => void } = $props()

  const FIRST_ENTRIES = 10

  const logs = $derived(metronome.logs)
  const best = $derived(records(logs))
  let chosen = $state<string | null>(null)
  /** Falls back to the most recent one, also when the chosen record is deleted. */
  const record = $derived(best.find((r) => r.key === chosen) ?? best[0])
  let picking = $state(false)
  let showAll = $state(false)
  let menu = $state.raw<LogEntry | null>(null)
  let editing = $state.raw<LogEntry | null>(null)
  let deleting = $state.raw<LogEntry | null>(null)

  async function save(entry: LogEntry) {
    await metronome.saveLog(entry)
    editing = null
  }

  async function remove(entry: LogEntry) {
    await metronome.deleteLog(entry.id)
    deleting = null
  }
</script>

<div class="panelled">
  {#if wide.current && logs.length > 0}
    <aside class="panel">
      <h2>Best clean BPM</h2>
      {#each best as { key, patternName, subdivision, best: bpm } (key)}
        <button class="pick" aria-current={key === record?.key} onclick={() => (chosen = key)}>
          <span>{patternName}<small>{subdivision}</small></span>
          {bpm}
        </button>
      {:else}
        <p>No clean tempos yet.</p>
      {/each}
    </aside>
  {/if}
  <main class="page tabbed" aria-label="Progress">
    {#if !wide.current}<h1>Progress</h1>{/if}
    {#if logs.length === 0}
      <div class="empty">
        <h2>No clean tempos yet</h2>
        <p>Finish a practice to add one.</p>
        <button class="primary" onclick={onpractice}>Start practice</button>
      </div>
    {:else}
      {#if record}
        <section class="card">
          <div class="top">
            <div>
              <b>{record.patternName} · {record.subdivision}</b>
              {#if best.length > 1 && !wide.current}<button class="change" onclick={() => (picking = true)}>Change</button>{/if}
            </div>
            <div class="best"><strong>{record.best}</strong><small>Best clean BPM</small></div>
          </div>
          {#key record.key}<Chart weeks={weeklyBest(logs, record.key)} />{/key}
        </section>
        {#if !wide.current}
          <h2 class="label">Best clean BPM</h2>
          <ul>
            {#each best as { key, patternName, subdivision, best: bpm } (key)}
              <li class="record"><span>{patternName} <small>{subdivision}</small></span><strong>{bpm}</strong></li>
            {/each}
          </ul>
        {/if}
      {:else}
        <p>No clean tempos yet. Mark a practice as Clean to see your best tempo here.</p>
      {/if}

      <h2 class="label">Recent log</h2>
      <ul>
        {#each showAll ? logs : logs.slice(0, FIRST_ENTRIES) as entry (entry.id)}
          <li>
            <span>
              <b>{entry.patternName}</b><br />
              <small>{formatDay(entry.date)} · {entry.subdivision} · {entry.bpm} BPM · {Math.round(entry.seconds / 60)} min</small>
            </span>
            <span class={['result', entry.clean && 'clean']}>{entry.clean ? 'Clean' : 'Not yet'}</span>
            <button class="more" aria-label="More for {entry.patternName}, {formatDay(entry.date)}" onclick={() => (menu = entry)}><Icon name="more" size={24} /></button>
          </li>
        {/each}
      </ul>
      {#if !showAll && logs.length > FIRST_ENTRIES}
        <button class="control" onclick={() => (showAll = true)}>Show all {logs.length}</button>
      {/if}
    {/if}
  </main>
</div>

{#if picking}
  <Sheet title="Show progress for" onclose={() => (picking = false)}>
    {#each best as { key, patternName, subdivision } (key)}
      <button class="menu-item" aria-current={key === record?.key} onclick={() => ((chosen = key), (picking = false))}>{patternName} · {subdivision}</button>
    {/each}
  </Sheet>
{/if}
{#if menu}
  {const entry = $derived(menu)}
  <Sheet title="{entry.patternName}, {formatDay(entry.date)}" onclose={() => (menu = null)}>
    <button class="menu-item" onclick={() => ((editing = entry), (menu = null))}>Edit</button>
    <button class="menu-item delete" onclick={() => ((deleting = entry), (menu = null))}>Delete</button>
  </Sheet>
{/if}
{#if editing}
  {const entry = $derived(editing)}
  <Sheet title="{entry.patternName}, {formatDay(entry.date)}" onclose={() => (editing = null)}>
    <div class="edit">
      <NumberField label="BPM" min={MIN_BPM} max={MAX_BPM} value={entry.bpm} onchange={(bpm) => (editing = { ...entry, bpm })} />
      <div class="segments" role="group" aria-label="Result">
        <button aria-pressed={entry.clean} onclick={() => (editing = { ...entry, clean: true })}>Clean</button>
        <button aria-pressed={!entry.clean} onclick={() => (editing = { ...entry, clean: false })}>Not yet</button>
      </div>
      <button class="primary" onclick={() => save(entry)}>Save entry</button>
    </div>
  </Sheet>
{/if}
{#if deleting}
  {const entry = $derived(deleting)}
  <ConfirmSheet
    title="Delete this entry?"
    text="{entry.patternName} at {entry.bpm} BPM. Your records and chart will update."
    confirm="Delete entry"
    cancel="Keep entry"
    onconfirm={() => remove(entry)}
    onclose={() => (deleting = null)}
  />
{/if}

<style>
  h1 {
    font-size: 26px;
    font-weight: 600;
  }
  .label {
    margin-top: 4px;
    color: var(--text-2);
    font-size: 14px;
    font-weight: 500;
  }
  p,
  small {
    color: var(--text-2);
    font-size: 14px;
    font-weight: 500;
  }
  .empty {
    display: grid;
    flex: 1;
    align-content: center;
    gap: 4px;
  }
  .empty h2 {
    font-size: 22px;
    font-weight: 600;
  }
  .empty .primary {
    margin-top: 16px;
  }
  .top {
    display: flex;
    align-items: start;
    justify-content: space-between;
    gap: 12px;
  }
  b {
    font-size: 16px;
    font-weight: 600;
  }
  .change {
    display: block;
    min-height: 44px;
    padding-right: 24px;
    background: none;
    color: var(--text-2);
  }
  .best {
    text-align: right;
  }
  .best strong {
    display: block;
    color: var(--clean);
    font-size: 48px;
    line-height: 1;
  }
  .best small {
    white-space: nowrap;
  }
  ul {
    margin-top: -8px;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 64px;
    border-bottom: 1px solid var(--border);
  }
  li > span:first-child {
    flex: 1;
  }
  .record {
    min-height: 48px;
    font-size: 16px;
  }
  .record strong {
    font-size: 20px;
    font-weight: 600;
  }
  .result {
    color: var(--text-2);
  }
  .result.clean {
    color: var(--clean);
  }
  .more {
    display: grid;
    place-items: center end;
    width: 44px;
    height: 48px;
    background: none;
    color: var(--text-2);
  }
  .edit {
    display: grid;
    gap: 12px;
    padding: 0 12px;
  }
  @media (min-width: 1000px) {
    main {
      max-width: none !important;
    }
    .empty {
      width: 480px;
      margin: 0 auto;
    }
    .panel {
      gap: 4px;
    }
    .panel h2 {
      padding-bottom: 10px;
    }
    .panel p {
      padding: 0 12px;
    }
    .pick {
      display: flex;
      flex: none;
      align-items: center;
      justify-content: space-between;
      min-height: 56px;
      padding: 0 12px;
      border-radius: 12px;
      background: none;
      color: var(--text-2);
      font-size: 18px;
      font-weight: 600;
      text-align: left;
    }
    .pick span {
      font-size: 15px;
      font-weight: 500;
    }
    .pick small {
      display: block;
      color: var(--text-3);
      font-size: 13px;
    }
    .pick[aria-current='true'] {
      background: var(--raised);
      color: var(--text);
    }
  }
</style>

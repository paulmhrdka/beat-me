<script lang="ts">
  import { createBackup, parseBackup, type Backup } from '../domain/backup'
  import { formatDate } from '../domain/progress'
  import type { Metronome } from '../metronome.svelte'
  import ConfirmSheet from './ConfirmSheet.svelte'
  import Icon from './Icon.svelte'
  import Sheet from './Sheet.svelte'

  let { metronome }: { metronome: Metronome } = $props()

  const lastBackup = $derived(metronome.settings.lastBackup)
  let input: HTMLInputElement
  let backup = $state.raw<Backup | null>(null)
  let invalid = $state(false)
  let message = $state('')

  /** False when the player closes the share sheet. */
  async function send(file: File): Promise<boolean> {
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
        return true
      } catch (error) {
        if ((error as DOMException).name === 'AbortError') return false
        // Sharing was refused: download instead.
      }
    }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    return true
  }

  async function exportBackup() {
    message = ''
    const now = Date.now()
    const { data } = metronome
    const json = JSON.stringify(createBackup({ ...data, settings: { ...data.settings, lastBackup: now } }, now))
    const day = new Date(now).toLocaleDateString('sv') // 2026-12-26
    const sent = await send(new File([json], `paradido-backup-${day}.json`, { type: 'application/json' }))
    if (sent) metronome.update({ lastBackup: now })
  }

  async function read() {
    const file = input.files?.[0]
    if (!file) return
    message = ''
    backup = parseBackup(await file.text().catch(() => ''))
    invalid = !backup
    // Choosing the same file again must count as a change.
    input.value = ''
  }

  async function restore(data: Backup) {
    await metronome.restore(data)
    backup = null
    message = 'Backup restored.'
  }
</script>

<section class="card">
  <div class="card-title">
    Last backup
    <small>{lastBackup ? formatDate(lastBackup) : 'Never'}</small>
  </div>
  <div class="buttons">
    <button class="primary" onclick={exportBackup}><Icon name="share" />Export</button>
    <button class="control" onclick={() => input.click()}><Icon name="restore" />Restore</button>
  </div>
  <input bind:this={input} type="file" accept=".json,application/json" aria-label="Backup file" hidden onchange={read} />
  {#if message}<p role="status">{message}</p>{/if}
</section>

{#if backup}
  {const data = $derived(backup)}
  <ConfirmSheet
    title="Replace your current data?"
    text="The backup from {formatDate(data.exportedAt)} will replace all patterns, sessions, log entries and settings on this device."
    confirm="Replace data"
    cancel="Cancel"
    onconfirm={() => restore(data)}
    onclose={() => (backup = null)}
  />
{/if}
{#if invalid}
  <Sheet title="This file can’t be restored" onclose={() => (invalid = false)}>
    <div class="invalid">
      <p>It isn’t a valid Paradido backup. Your current data hasn’t changed.</p>
      <button class="primary" onclick={() => ((invalid = false), input.click())}>Choose another file</button>
      <button class="control" onclick={() => (invalid = false)}>Close</button>
    </div>
  </Sheet>
{/if}

<style>
  small,
  p {
    color: var(--text-2);
    font-size: 14px;
  }
  .buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .buttons button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 48px;
    border-radius: 12px;
    font-size: 16px;
    font-weight: 600;
  }
  .invalid {
    display: grid;
    gap: 12px;
    padding: 0 12px;
  }
  .invalid .control {
    min-height: 56px;
    border-radius: 16px;
  }
</style>

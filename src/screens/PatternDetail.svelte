<script lang="ts">
  import { onDestroy } from 'svelte'
  import { isCustom, type Pattern } from '../domain/patterns'
  import type { Metronome } from '../metronome.svelte'
  import NoteStrip from '../ui/NoteStrip.svelte'

  let { metronome, pattern, onuse, onedit, onduplicate }: {
    metronome: Metronome
    pattern: Pattern
    onuse: () => void
    onedit: () => void
    onduplicate: () => void
  } = $props()

  const custom = $derived(isCustom(pattern))

  function preview() {
    if (metronome.preview) return metronome.toggle()
    if (metronome.playing) metronome.toggle()
    // Stopping a long practice asks how it went first.
    if (metronome.questions.length === 0) metronome.playPreview(pattern)
  }

  onDestroy(() => metronome.preview && metronome.toggle())
</script>

<main class="page">
  <header>
    <h1>{pattern.name}</h1>
    <p>{custom ? 'Custom' : 'Built-in'} · {pattern.groups.flat().length} notes · {pattern.subdivision}</p>
  </header>
  <div class="strip"><NoteStrip groups={pattern.groups} current={metronome.preview ? metronome.noteIndex : null} /></div>
  <div class="actions">
    <button class="control" onclick={preview}>{metronome.preview ? 'Stop preview' : 'Play preview'}</button>
    {#if custom}<button class="control" onclick={onedit}>Edit</button>{/if}
    <button class="control" onclick={onduplicate}>{custom ? 'Duplicate' : 'Duplicate and edit'}</button>
  </div>
  <button class="primary" onclick={onuse}>Use in metronome</button>
</main>

<style>
  h1 {
    font-size: 22px;
    font-weight: 600;
  }
  p {
    color: var(--text-2);
  }
  .strip {
    padding: 16px 16px 24px;
    border-radius: 20px;
    background: var(--sunken);
  }
  .actions {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: 12px;
  }
</style>

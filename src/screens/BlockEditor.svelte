<script lang="ts">
  import { MAX_BPM, MIN_BPM, SIGNATURES, subdivisionsFor } from '../domain/metronome'
  import { MAX_MINUTES, withBlockPattern, withBlockSignature, type Block } from '../domain/sessions'
  import { untrack } from 'svelte'
  import type { Metronome } from '../metronome.svelte'
  import GapCard from '../ui/GapCard.svelte'
  import Icon from '../ui/Icon.svelte'
  import Notes from '../ui/Notes.svelte'
  import NumberField from '../ui/NumberField.svelte'
  import Select from '../ui/Select.svelte'
  import TrainerFields from '../ui/TrainerFields.svelte'
  import PatternPicker from './PatternPicker.svelte'

  let { metronome, title, block, inline, onsave, onback }: {
    metronome: Metronome
    title: string
    block: Block
    /** Beside the session on desktop: every change applies at once. */
    inline: boolean
    onsave: (block: Block) => void
    onback: () => void
  } = $props()

  // svelte-ignore state_referenced_locally
  let draft = $state.raw(block)
  let picking = $state(false)

  $effect(() => {
    const changed = draft
    if (inline && changed !== block) untrack(() => onsave(changed))
  })

  function change(part: Partial<Block>) {
    draft = { ...draft, ...part }
  }
</script>

<svelte:element this={inline ? 'section' : 'main'} class={inline ? 'inline' : 'page'} aria-label={inline ? 'Block' : undefined}>
  <header>
    {#if !inline}<button class="round" aria-label="Back" onclick={onback}><Icon name="back" /></button>{/if}
    <h1>{title}</h1>
  </header>

  <button class="control pattern" onclick={() => (picking = true)}>
    <span>{draft.pattern.name}<Notes pattern={draft.pattern} /></span>
    <Icon name="chevron" />
  </button>

  <div class="pair">
    <div>
      <span>Subdivision</span>
      <Select label="Subdivision" value={draft.subdivision} options={subdivisionsFor(draft.signature)} onchange={(subdivision) => change({ subdivision })} />
    </div>
    <div>
      <span>Time signature</span>
      <Select label="Time signature" value={draft.signature} options={SIGNATURES} onchange={(signature) => (draft = withBlockSignature(draft, signature))} />
    </div>
  </div>

  <div class="row">
    <span>Length</span>
    <div class="stepper">
      <button class="control" aria-label="1 minute shorter" disabled={draft.minutes <= 1} onclick={() => change({ minutes: draft.minutes - 1 })}><Icon name="remove" /></button>
      <output>{draft.minutes} min</output>
      <button class="control" aria-label="1 minute longer" disabled={draft.minutes >= MAX_MINUTES} onclick={() => change({ minutes: draft.minutes + 1 })}><Icon name="add" /></button>
    </div>
  </div>

  <div class="segments" role="group" aria-label="Tempo">
    <button aria-pressed={!draft.trainerOn} onclick={() => change({ trainerOn: false })}>Fixed tempo</button>
    <button aria-pressed={draft.trainerOn} onclick={() => change({ trainerOn: true })}>Speed trainer</button>
  </div>
  {#if draft.trainerOn}
    <TrainerFields trainer={draft.trainer} onchange={(trainer) => change({ trainer })} />
  {:else}
    <NumberField label="BPM" min={MIN_BPM} max={MAX_BPM} value={draft.bpm} onchange={(bpm) => change({ bpm })} />
  {/if}
  <GapCard on={draft.gapOn} gap={draft.gap} onchange={change} />

  {#if !inline}<button class="primary" onclick={() => onsave(draft)}>Save block</button>{/if}
</svelte:element>

{#if picking}
  <PatternPicker {metronome} selected={draft.pattern.id} onchoose={(pattern) => (draft = withBlockPattern(draft, pattern))} onclose={() => (picking = false)} />
{/if}

<style>
  .inline {
    display: grid;
    gap: 16px;
    padding: 24px;
    border: 1px solid var(--border);
    border-radius: 20px;
    background: var(--surface);
  }
  header,
  .row,
  .stepper {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  h1 {
    font-size: 22px;
    font-weight: 600;
  }
  .pattern {
    display: flex;
    justify-content: space-between;
    padding: 12px 16px;
    font-size: 16px;
    font-weight: 600;
    text-align: left;
  }
  .pattern > span:first-child {
    display: grid;
    gap: 4px;
  }
  .pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    color: var(--text-2);
    font-size: 14px;
  }
  .pair > div {
    display: grid;
    gap: 4px;
  }
  .row {
    justify-content: space-between;
  }
  .stepper .control {
    width: 48px;
  }
  .stepper output {
    min-width: 64px;
    font-size: 18px;
    font-weight: 600;
    text-align: center;
  }
  :disabled {
    opacity: 0.4;
  }
  .primary {
    margin-top: auto;
  }
</style>
